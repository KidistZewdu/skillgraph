import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '../src/lib/crypto.js'

describe('password hashing', () => {
  it('hashes and verifies passwords', async () => {
    const hash = await hashPassword('my-secret-pass')
    expect(hash).toMatch(/^scrypt\$/)
    await expect(verifyPassword('my-secret-pass', hash)).resolves.toBe(true)
    await expect(verifyPassword('wrong', hash)).resolves.toBe(false)
  })
})