import { describe, it, expect } from 'vitest';
import { Ed25519IdentityAdapter } from '../../src/adapters/identity/ed25519-adapter.js';
import { isValidSignedObject } from '../../src/domain/index.js';

describe('Ed25519IdentityAdapter', () => {
  const adapter = new Ed25519IdentityAdapter();

  describe('generateKeyPair', () => {
    it('should generate a valid Ed25519 keypair', async () => {
      const keypair = await adapter.generateKeyPair();

      expect(keypair.publicKey).toBeInstanceOf(Uint8Array);
      expect(keypair.publicKey.length).toBe(32);
      expect(keypair.privateKey).toBeInstanceOf(Uint8Array);
      expect(keypair.privateKey.length).toBe(32);
    });

    it('should generate unique keypairs each time', async () => {
      const keypair1 = await adapter.generateKeyPair();
      const keypair2 = await adapter.generateKeyPair();

      expect(keypair1.publicKey).not.toEqual(keypair2.publicKey);
      expect(keypair1.privateKey).not.toEqual(keypair2.privateKey);
    });
  });

  describe('sign and verify', () => {
    it('should sign data and verify the signature', async () => {
      const keypair = await adapter.generateKeyPair();
      const data = new TextEncoder().encode('Hello, Strand Social!');

      const signature = await adapter.sign(keypair.privateKey, data);
      expect(signature).toBeInstanceOf(Uint8Array);
      expect(signature.length).toBe(64);

      const isValid = await adapter.verify(keypair.publicKey, signature, data);
      expect(isValid).toBe(true);
    });

    it('should fail verification with wrong data', async () => {
      const keypair = await adapter.generateKeyPair();
      const data = new TextEncoder().encode('Hello, Strand Social!');
      const wrongData = new TextEncoder().encode('Wrong data');

      const signature = await adapter.sign(keypair.privateKey, data);
      const isValid = await adapter.verify(keypair.publicKey, signature, wrongData);
      expect(isValid).toBe(false);
    });

    it('should fail verification with wrong public key', async () => {
      const keypair1 = await adapter.generateKeyPair();
      const keypair2 = await adapter.generateKeyPair();
      const data = new TextEncoder().encode('Hello, Strand Social!');

      const signature = await adapter.sign(keypair1.privateKey, data);
      const isValid = await adapter.verify(keypair2.publicKey, signature, data);
      expect(isValid).toBe(false);
    });
  });

  describe('createActor', () => {
    it('should create an Actor with a DID derived from the public key', async () => {
      const keypair = await adapter.generateKeyPair();
      const actor = adapter.createActor(keypair, {
        name: 'Alice',
        preferredUsername: 'alice',
        summary: 'A test actor',
        domain: 'example.com',
      });

      expect(actor.id).toMatch(/^did:key:z/);
      expect(actor.name).toBe('Alice');
      expect(actor.preferredUsername).toBe('alice');
      expect(actor.summary).toBe('A test actor');
      expect(actor.url).toBe('https://example.com/');
      expect(actor.publicKey.algorithm).toBe('Ed25519');
      expect(actor.publicKey.owner).toBe(actor.id);
      expect(actor.publicKey.id).toBe(`${actor.id}#key-1`);
      expect(actor.publicKey.publicKeyMultibase).toMatch(/^z/);
      expect(actor.publicKey.publicKeyBase64).toBeTruthy();
      expect(actor.created).toBeTruthy();
    });

    it('should work without optional fields', async () => {
      const keypair = await adapter.generateKeyPair();
      const actor = adapter.createActor(keypair, {
        name: 'Bob',
        preferredUsername: 'bob',
      });

      expect(actor.id).toMatch(/^did:key:z/);
      expect(actor.name).toBe('Bob');
      expect(actor.summary).toBeUndefined();
      expect(actor.url).toBeUndefined();
    });
  });

  describe('createIdentity', () => {
    it('should create an Identity with actor and keypair', async () => {
      const keypair = await adapter.generateKeyPair();
      const identity = adapter.createIdentity(keypair, {
        name: 'Carol',
        preferredUsername: 'carol',
      });

      expect(identity.actor).toBeDefined();
      expect(identity.actor.name).toBe('Carol');
      expect(identity.keypair).toBe(keypair);
    });
  });

  describe('signObject and verifySignedObject', () => {
    it('should sign an object and verify the signature', async () => {
      const keypair = await adapter.generateKeyPair();
      const actor = adapter.createActor(keypair, {
        name: 'Dave',
        preferredUsername: 'dave',
      });

      const content = { type: 'Note', content: 'Hello world!' };
      const signed = await adapter.signObject(keypair.privateKey, content, actor.id);

      expect(signed.object).toEqual(content);
      expect(signed.signer).toBe(actor.id);
      expect(signed.signature).toBeTruthy();
      expect(signed.signedAt).toBeTruthy();
      expect(isValidSignedObject(signed)).toBe(true);

      const isValid = await adapter.verifySignedObject(signed, keypair.publicKey);
      expect(isValid).toBe(true);
    });

    it('should fail verification with wrong public key', async () => {
      const keypair1 = await adapter.generateKeyPair();
      const keypair2 = await adapter.generateKeyPair();

      const content = { type: 'Note', content: 'Hello world!' };
      const signed = await adapter.signObject(keypair1.privateKey, content, keypair1.publicKey.toString());

      const isValid = await adapter.verifySignedObject(signed, keypair2.publicKey);
      expect(isValid).toBe(false);
    });
  });

  describe('exportKeyPair and importKeyPair', () => {
    it('should round-trip a keypair through export/import', async () => {
      const keypair = await adapter.generateKeyPair();
      const exported = adapter.exportKeyPair(keypair);

      expect(typeof exported.publicKeyBase64).toBe('string');
      expect(typeof exported.privateKeyBase64).toBe('string');

      const imported = adapter.importKeyPair(exported);

      expect(imported.publicKey).toEqual(keypair.publicKey);
      expect(imported.privateKey).toEqual(keypair.privateKey);
    });

    it('should produce base64 strings', async () => {
      const keypair = await adapter.generateKeyPair();
      const exported = adapter.exportKeyPair(keypair);

      // Base64 strings should only contain valid characters
      const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
      expect(exported.publicKeyBase64).toMatch(base64Regex);
      expect(exported.privateKeyBase64).toMatch(base64Regex);
    });

    it('should allow signing after import', async () => {
      const keypair = await adapter.generateKeyPair();
      const exported = adapter.exportKeyPair(keypair);
      const imported = adapter.importKeyPair(exported);

      const data = new TextEncoder().encode('Test after import');
      const signature = await adapter.sign(imported.privateKey, data);
      const isValid = await adapter.verify(imported.publicKey, signature, data);
      expect(isValid).toBe(true);
    });
  });
});