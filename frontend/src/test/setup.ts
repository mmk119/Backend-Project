// Test setup: start the fake API and clean up after each test
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server'

// fail on requests without a handler
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  cleanup()
  // remove the server.use() overrides
  server.resetHandlers()
})

afterAll(() => server.close())
