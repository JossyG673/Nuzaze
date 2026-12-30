/**
 * NUZAZE — Platform biometric / device-authentication gate.
 *
 * Uses the WebAuthn platform authenticator (fingerprint, face, device PIN) as a
 * *convenience gate*. Because the data key must be available after the gate,
 * biometric unlock is only offered in device-key mode, and the UI explains that
 * trade-off explicitly.
 */

const CREDENTIAL_KEY = 'nuzaze.webauthn.credential';

export function biometricsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof PublicKeyCredential !== 'undefined' &&
    Boolean(PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable)
  );
}

export async function platformAuthenticatorAvailable(): Promise<boolean> {
  if (!biometricsSupported()) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

function randomChallenge(): Uint8Array {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytes;
}

export async function registerBiometric(label: string): Promise<boolean> {
  if (!(await platformAuthenticatorAvailable())) return false;
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: randomChallenge() as unknown as BufferSource,
        rp: { name: 'ኑዛዜ — NUZAZE', id: location.hostname },
        user: {
          id: crypto.getRandomValues(new Uint8Array(16)) as unknown as BufferSource,
          name: label || 'nuzaze-user',
          displayName: label || 'NUZAZE',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60_000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;
    if (!credential) return false;
    localStorage.setItem(CREDENTIAL_KEY, btoa(String.fromCharCode(...new Uint8Array(credential.rawId))));
    return true;
  } catch {
    return false;
  }
}

export function biometricEnrolled(): boolean {
  try {
    return Boolean(localStorage.getItem(CREDENTIAL_KEY));
  } catch {
    return false;
  }
}

export function clearBiometric(): void {
  try {
    localStorage.removeItem(CREDENTIAL_KEY);
  } catch {
    /* ignore */
  }
}

export async function assertBiometric(): Promise<boolean> {
  const raw = localStorage.getItem(CREDENTIAL_KEY);
  if (!raw) return false;
  try {
    const id = Uint8Array.from(atob(raw), (char) => char.charCodeAt(0));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomChallenge() as unknown as BufferSource,
        rpId: location.hostname,
        allowCredentials: [{ id: id as unknown as BufferSource, type: 'public-key' }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    return Boolean(assertion);
  } catch {
    return false;
  }
}
