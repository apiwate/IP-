import { Elysia } from 'elysia'

export type Role = 'buyer' | 'admin'

export interface SessionUser {
  id: string
  role: Role
}

export const mockSessions = new Map<string, SessionUser>([
  ['week7-test-buyer', { id: 'buyer-01', role: 'buyer' }],
  ['week7-test-admin', { id: 'admin-01', role: 'admin' }],
])

const demoResources = [
  { id: 'res-201', code: 'ADP-USB-C-01', name: 'USB-C Adapter' },
  { id: 'res-202', code: 'KBD-WL-02', name: 'Wireless Keyboard' },
]

const demoProducts = [
  { id: 'notebook', name: 'สมุดบันทึก', priceSatang: 12900, available: true },
  { id: 'pen', name: 'ปากกาสีน้ำเงิน', priceSatang: 2500, available: false },
]

export const authPlugin = new Elysia({ name: 'auth-plugin' })
  .derive(({ cookie }) => {
    const sessionId =
      cookie.demo_session?.value ??
      cookie.session?.value
    const currentUser =
      typeof sessionId === 'string'
        ? (mockSessions.get(sessionId) ?? null)
        : null

    return { currentUser }
  })
  .get('/api/v1/week7/demo/product', ({ currentUser, set }) => {
    if (!currentUser) {
      set.status = 401
      return { error: { code: 'UNAUTHENTICATED' } }
    }

    return { data: demoProducts }
  })
  .get('/api/v1/week7/demo/products', ({ currentUser, set }) => {
    if (!currentUser) {
      set.status = 401
      return { error: { code: 'UNAUTHENTICATED' } }
    }

    return { data: demoResources }
  })
  .get('/api/v1/week7/demo/resources', ({ currentUser, set }) => {
    if (!currentUser) {
      set.status = 401
      return { error: { code: 'UNAUTHENTICATED' } }
    }

    return { data: demoResources }
  })
  .get('/api/v1/week7/demo/admin/audit', ({ currentUser, set }) => {
    if (!currentUser) {
      set.status = 401
      return { error: { code: 'UNAUTHENTICATED' } }
    }

    if (currentUser.role !== 'admin') {
      set.status = 403
      return { error: { code: 'FORBIDDEN' } }
    }

    return { data: { allowed: true } }
  })

export const authDemoRoutes = authPlugin
