import type { Access } from 'payload'

import { isAdminUser } from '../lib/roles'

/** Πρόσβαση μόνο για διαχειριστές. */
export const isAdmin: Access = ({ req: { user } }) => isAdminUser(user)
