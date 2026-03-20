import { describe, it, expect } from 'vitest'
import { NAV_ITEMS } from './sidebar-config'

describe('Sidebar Configuration', () => {
  it('should have correct navigation items for admin role', () => {
    const adminItems = NAV_ITEMS.admin
    expect(adminItems).toBeDefined()
    expect(adminItems.some(item => item.title === 'Dashboard')).toBe(true)
    expect(adminItems.some(item => item.title === 'Organization')).toBe(true)
    expect(adminItems.some(item => item.title === 'Staff Directory')).toBe(true)
    expect(adminItems.some(item => item.title === 'Audit Logs')).toBe(true)
  })

  it('should have correct navigation items for manager role', () => {
    const managerItems = NAV_ITEMS.manager
    expect(managerItems).toBeDefined()
    expect(managerItems.some(item => item.title === 'Overview')).toBe(true)
    expect(managerItems.some(item => item.title === 'Shift Builder')).toBe(true)
    expect(managerItems.some(item => item.title === 'Swap Requests')).toBe(true)
  })

  it('should have correct navigation items for staff role', () => {
    const staffItems = NAV_ITEMS.staff
    expect(staffItems).toBeDefined()
    expect(staffItems.some(item => item.title === 'Dashboard')).toBe(true)
    expect(staffItems.some(item => item.title === 'My Schedule')).toBe(true)
    expect(staffItems.some(item => item.title === 'Shift Marketplace')).toBe(true)
  })

  it('should have icons defined for all top-level items', () => {
    const allRoles = Object.values(NAV_ITEMS).flat()
    allRoles.forEach(item => {
      expect(item.icon).toBeDefined()
    })
  })
})
