/**
 * @fileoverview Unit tests for admin/customer role checks, sign-in/sign-up
 * flows, session revocation when admin tries the customer portal, and
 * fail-closed behavior when `VITE_ADMIN_EMAIL` is missing.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMocks = vi.hoisted(() => ({
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  syncCustomerAccount: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  signInWithEmailAndPassword: authMocks.signInWithEmailAndPassword,
  createUserWithEmailAndPassword: authMocks.createUserWithEmailAndPassword,
  signOut: authMocks.signOut,
  updateProfile: authMocks.updateProfile,
}));

vi.mock("../lib/firebase", () => ({
  auth: { name: "mock-auth" },
  db: { name: "mock-db" },
}));

vi.mock("../lib/syncCustomer", () => ({
  syncCustomerAccount: authMocks.syncCustomerAccount,
}));

import { isAdminEmail } from "../lib/constants";
import {
  signInCustomer,
  signUpCustomer,
} from "../components/public/CustomerLogin/authActions";

describe("isAdminEmail", () => {
  it("matches case-insensitively and ignores surrounding whitespace", () => {
    expect(isAdminEmail("admin@test.com")).toBe(true);
    expect(isAdminEmail("  ADMIN@Test.COM  ")).toBe(true);
  });

  it("rejects non-admin, empty, null, and undefined emails", () => {
    expect(isAdminEmail("customer@example.com")).toBe(false);
    expect(isAdminEmail("")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
    expect(isAdminEmail(undefined)).toBe(false);
  });

  it("fails closed when VITE_ADMIN_EMAIL is unset", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_ADMIN_EMAIL", "");
    const fresh = await import("../lib/constants");
    expect(fresh.ADMIN_EMAIL).toBe("");
    expect(fresh.isAdminEmail("admin@test.com")).toBe(false);
    expect(fresh.isAdminEmail("")).toBe(false);
    vi.unstubAllEnvs();
  });
});

describe("signInCustomer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks admin email before contacting Firebase Auth", async () => {
    const err = await signInCustomer({
      email: "ADMIN@test.com",
      password: "secret",
    });
    expect(err).toContain("admin portal");
    expect(authMocks.signInWithEmailAndPassword).not.toHaveBeenCalled();
    expect(authMocks.syncCustomerAccount).not.toHaveBeenCalled();
  });

  it("signs out immediately if Firebase returns a canonical admin email", async () => {
    authMocks.signInWithEmailAndPassword.mockResolvedValue({
      user: { uid: "u-admin", email: "admin@test.com", displayName: "Admin" },
    });
    const err = await signInCustomer({
      email: "alias@example.com",
      password: "secret",
    });
    expect(err).toContain("admin portal");
    expect(authMocks.signOut).toHaveBeenCalledTimes(1);
    expect(authMocks.syncCustomerAccount).not.toHaveBeenCalled();
  });

  it("allows valid customer sign-in and syncs customer profile", async () => {
    const customerUser = {
      uid: "u-cust-1",
      email: "buyer@example.com",
      displayName: "Pat Buyer",
    };
    authMocks.signInWithEmailAndPassword.mockResolvedValue({ user: customerUser });
    authMocks.syncCustomerAccount.mockResolvedValue("cust-doc-1");

    const err = await signInCustomer({
      email: "  Buyer@Example.com ",
      password: "password123",
    });
    expect(err).toBeNull();
    expect(authMocks.signInWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      "buyer@example.com",
      "password123",
    );
    expect(authMocks.syncCustomerAccount).toHaveBeenCalledWith(customerUser, {
      name: "Pat Buyer",
    });
  });

  it("propagates Firebase auth errors for wrong passwords", async () => {
    authMocks.signInWithEmailAndPassword.mockRejectedValue(
      new Error("Firebase: Error (auth/wrong-password)."),
    );
    await expect(
      signInCustomer({ email: "buyer@example.com", password: "wrong" }),
    ).rejects.toThrow("auth/wrong-password");
  });
});

describe("signUpCustomer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks admin email from registering via customer sign-up", async () => {
    const err = await signUpCustomer({
      name: "Admin",
      phone: "555-0100",
      email: "admin@test.com",
      password: "password123",
    });
    expect(err).toContain("admin portal");
    expect(authMocks.createUserWithEmailAndPassword).not.toHaveBeenCalled();
  });

  it("creates customer, sets display name, and syncs phone/name to Firestore", async () => {
    const newUser = { uid: "u-new", email: "new@example.com" };
    authMocks.createUserWithEmailAndPassword.mockResolvedValue({ user: newUser });
    authMocks.updateProfile.mockResolvedValue(undefined);
    authMocks.syncCustomerAccount.mockResolvedValue("cust-new");

    const err = await signUpCustomer({
      name: "  Jamie Lee ",
      phone: " 555-0199 ",
      email: "New@Example.com",
      password: "password123",
    });
    expect(err).toBeNull();
    expect(authMocks.updateProfile).toHaveBeenCalledWith(newUser, {
      displayName: "Jamie Lee",
    });
    expect(authMocks.syncCustomerAccount).toHaveBeenCalledWith(newUser, {
      name: "Jamie Lee",
      phone: "555-0199",
    });
  });
});
