import { describe, expect, it } from "vitest";
import { extractFirebaseProfile } from "./firebase-claims";

const now = 1_800_000_000;

function token(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sub: "firebase-uid-123",
    email: "Client@Example.com",
    email_verified: true,
    iat: now - 30,
    auth_time: now - 30,
    firebase: { sign_in_provider: "google.com" },
    name: "Ana María López",
    given_name: "Ana",
    family_name: "López",
    picture: "https://lh3.googleusercontent.com/a/photo",
    ...overrides,
  };
}

describe("extractFirebaseProfile", () => {
  it("extrae el perfil de un token de Google", () => {
    const profile = extractFirebaseProfile(token(), now);
    expect(profile).toEqual({
      uid: "firebase-uid-123",
      email: "client@example.com",
      emailVerified: true,
      provider: "google.com",
      displayName: "Ana María López",
      firstName: "Ana",
      lastName: "López",
      avatarUrl: "https://lh3.googleusercontent.com/a/photo",
    });
  });

  it("acepta correo/contraseña aunque el correo aún no esté verificado", () => {
    const profile = extractFirebaseProfile(
      token({
        email_verified: false,
        firebase: { sign_in_provider: "password" },
        name: undefined,
        given_name: undefined,
        family_name: undefined,
        picture: undefined,
      }),
      now,
    );
    expect(profile?.emailVerified).toBe(false);
    expect(profile?.provider).toBe("password");
    expect(profile?.displayName).toBe("");
    expect(profile?.avatarUrl).toBe("");
  });

  it("rechaza tokens sin uid, sin correo o emitidos en el futuro", () => {
    expect(extractFirebaseProfile(token({ sub: "" }), now)).toBeNull();
    expect(extractFirebaseProfile(token({ sub: undefined }), now)).toBeNull();
    expect(extractFirebaseProfile(token({ email: "" }), now)).toBeNull();
    expect(extractFirebaseProfile(token({ email: "sin-arroba" }), now)).toBeNull();
    expect(extractFirebaseProfile(token({ iat: now + 600 }), now)).toBeNull();
    expect(extractFirebaseProfile(token({ auth_time: now + 600 }), now)).toBeNull();
  });

  it("exige email_verified booleano y un proveedor permitido", () => {
    expect(extractFirebaseProfile(token({ email_verified: "true" }), now)).toBeNull();
    expect(extractFirebaseProfile(token({ email_verified: undefined }), now)).toBeNull();
    expect(
      extractFirebaseProfile(token({ firebase: { sign_in_provider: "anonymous" } }), now),
    ).toBeNull();
    expect(extractFirebaseProfile(token({ firebase: undefined }), now)).toBeNull();
  });

  it("descarta fotos que no sean HTTPS", () => {
    expect(
      extractFirebaseProfile(token({ picture: "http://example.com/a.png" }), now)?.avatarUrl,
    ).toBe("");
    expect(extractFirebaseProfile(token({ picture: "javascript:alert(1)" }), now)?.avatarUrl).toBe(
      "",
    );
  });

  it("divide el nombre cuando faltan given_name/family_name", () => {
    const profile = extractFirebaseProfile(
      token({ given_name: undefined, family_name: undefined }),
      now,
    );
    expect(profile?.firstName).toBe("Ana");
    expect(profile?.lastName).toBe("María López");
  });
});
