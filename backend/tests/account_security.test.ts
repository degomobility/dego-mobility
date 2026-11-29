import request from "supertest";
import { createApp } from "../src/app";
import { TripStatus } from "../src/constants/tripStatus";
import { Customer } from "../src/modules/customers/customer.model";
import { Trip } from "../src/modules/trips/trip.model";
import { TripLocation } from "../src/modules/trips/tripLocation.model";
import { User } from "../src/modules/users/user.model";
import { mockEmailDelivery, capturedCode, registerAndVerify } from "./authTestHelpers";
import { setupTestDB } from "./setup";
import mongoose from "mongoose";

setupTestDB();
beforeEach(() => mockEmailDelivery());
afterEach(() => jest.restoreAllMocks());

const app = createApp();

const account = {
  name: "Rider One",
  email: "rider.one@example.com",
  phone: "+250788000001",
  password: "OldPassword123",
  role: "CUSTOMER" as const,
};

describe("email recovery and account privacy", () => {
  it("verifies registration email before allowing login", async () => {
    const registration = await request(app)
      .post("/api/v1/auth/register")
      .send(account);
    expect(registration.status).toBe(201);
    expect(registration.body.data.requiresEmailVerification).toBe(true);

    const blockedLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: account.email, password: account.password });
    expect(blockedLogin.status).toBe(403);

    const verification = await request(app)
      .post("/api/v1/auth/verify-email")
      .send({
        email: account.email,
        code: capturedCode(account.email, "email verification"),
      });
    expect(verification.status).toBe(200);
    expect(verification.body.data.tokens.accessToken).toBeDefined();
  });

  it("resets a password with a one-time email code and revokes existing sessions", async () => {
    const { auth } = await registerAndVerify(app, account);
    const oldToken = auth.tokens.accessToken;

    const requested = await request(app)
      .post("/api/v1/auth/password-reset/request")
      .send({ email: account.email });
    expect(requested.status).toBe(200);
    expect(requested.body.message).toMatch(/If an account exists/);

    const reset = await request(app)
      .post("/api/v1/auth/password-reset/confirm")
      .send({
        email: account.email,
        code: capturedCode(account.email, "password reset"),
        password: "NewPassword123",
      });
    expect(reset.status).toBe(200);

    const oldSession = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${oldToken}`);
    expect(oldSession.status).toBe(401);

    const newLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: account.email, password: "NewPassword123" });
    expect(newLogin.status).toBe(200);
  });

  it("anonymizes personal ride data and revokes access after account deletion", async () => {
    const { auth } = await registerAndVerify(app, account);
    const customer = await Customer.findOne({ userId: auth.user.id });
    if (!customer) throw new Error("Customer test profile was not created.");
    customer.savedPlaces.push({
      name: "Home",
      address: "Private address",
      location: { type: "Point", coordinates: [29.2, -1.6] },
    });
    customer.trustedContacts.push({ name: "Trusted person", phone: "+250788999999" });
    await customer.save();

    const trip = await Trip.create({
      customerId: customer._id,
      pickup: {
        address: "Private pickup",
        location: { type: "Point", coordinates: [29.2, -1.6] },
      },
      destination: {
        address: "Private destination",
        location: { type: "Point", coordinates: [29.3, -1.7] },
      },
      distanceKm: 3,
      estimatedDurationMinutes: 10,
      estimatedFare: 1000,
      category: "STANDARD",
      status: TripStatus.RATED,
      paymentStatus: "PAID",
      paymentMethod: "CASH",
      fare: {
        baseFare: 500,
        distanceFare: 300,
        timeFare: 200,
        discount: 0,
        waitingFare: 0,
        totalAmount: 1000,
        currency: "RWF",
      },
    });
    await TripLocation.create({
      tripId: trip._id,
      driverId: new mongoose.Types.ObjectId(),
      location: { type: "Point", coordinates: [29.2, -1.6] },
      heading: 0,
      speed: 0,
    });

    jest.spyOn(global, "fetch").mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    }) as Response);

    await request(app)
      .post("/api/v1/auth/account-deletion/request")
      .send({ email: account.email });
    const deletion = await request(app)
      .post("/api/v1/auth/account-deletion/confirm")
      .send({
        email: account.email,
        code: capturedCode(account.email, "account deletion"),
      });

    expect(deletion.status).toBe(200);
    const deletedUser = await User.findById(auth.user.id);
    expect(deletedUser?.status).toBe("INACTIVE");
    expect(deletedUser?.email).toMatch(/^deleted-/);
    expect(deletedUser?.name).toBe("Deleted user");
    const anonymizedCustomer = await Customer.findById(customer._id);
    expect(anonymizedCustomer?.savedPlaces).toHaveLength(0);
    expect(anonymizedCustomer?.trustedContacts).toHaveLength(0);
    const anonymizedTrip = await Trip.findById(trip._id);
    expect(anonymizedTrip?.pickup.address).toBe("Removed");
    expect(anonymizedTrip?.pickup.location.coordinates).toEqual([0, 0]);
    expect(await TripLocation.countDocuments({ tripId: trip._id })).toBe(0);
    const oldSession = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${auth.tokens.accessToken}`);
    expect(oldSession.status).toBe(401);
  });

  it("does not delete an account while its ride is active", async () => {
    const { auth } = await registerAndVerify(app, account);
    const customer = await Customer.findOne({ userId: auth.user.id });
    if (!customer) throw new Error("Customer test profile was not created.");
    const activeTrip = await Trip.create({
      customerId: customer._id,
      pickup: { address: "Pickup", location: { type: "Point", coordinates: [29.2, -1.6] } },
      destination: { address: "Drop-off", location: { type: "Point", coordinates: [29.3, -1.7] } },
      distanceKm: 3,
      estimatedDurationMinutes: 10,
      estimatedFare: 1000,
      category: "STANDARD",
      status: TripStatus.TRIP_STARTED,
      paymentStatus: "PENDING",
      paymentMethod: "CASH",
      fare: {
        baseFare: 500,
        distanceFare: 300,
        timeFare: 200,
        discount: 0,
        waitingFare: 0,
        totalAmount: 1000,
        currency: "RWF",
      },
    });

    const fetchMock = jest.spyOn(global, "fetch");
    await request(app)
      .post("/api/v1/auth/account-deletion/request")
      .send({ email: account.email });
    const response = await request(app)
      .post("/api/v1/auth/account-deletion/confirm")
      .send({
        email: account.email,
        code: capturedCode(account.email, "account deletion"),
      });

    expect(response.status).toBe(409);
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await User.findById(auth.user.id))?.status).toBe("ACTIVE");
    expect(await Trip.exists({ _id: activeTrip._id })).toBeTruthy();
  });
});
