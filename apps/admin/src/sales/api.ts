import type { AlertSettings, AlertKind, Customers, CustomerDetail } from '../../../contracts/admin'
import type { Request } from '../http'
type Assignment = { owner: string | null; department: string | null }
const customerPath = (id: string) => 'customers/' + encodeURIComponent(id)
export function salesRequests(request: Request) {
  return {
    customers: (filters: string, signal: AbortSignal) =>
      request<Customers>('customers?' + filters, { signal }),
    customer: (id: string, signal: AbortSignal) =>
      request<CustomerDetail>(customerPath(id), { signal }),
    createCustomer: (data: Assignment & { name: string }) =>
      request<{ id: string }>('customers', { data }),
    editCustomer: (
      id: string,
      data: { version: number; name?: string; archived?: boolean } & Partial<Assignment>,
    ) => request(customerPath(id), { data }),
    saveContact: (
      id: string,
      data: {
        version: number
        name: string
        contact: string
        id?: string
        contactVersion?: number
      },
    ) =>
      request(customerPath(id) + '/contacts', {
        data: { ...data, source: '本人确认', basis: '独立授权' },
      }),
    link: (
      ref: string,
      data: {
        version: number
        customer: string | null
        customerVersion?: number
        contact: string | null
      },
    ) => request('inquiries/' + encodeURIComponent(ref) + '/link', { data }),
    alerts: (signal: AbortSignal) => request<AlertSettings>('alerts', { signal }),
    recipient: (data: {
      principal: string
      phone: string
      verify: boolean
      confirmed: boolean
      version: number
    }) => request('alerts/recipients', { data }),
    rule: (data: {
      id?: string
      version: number
      kind: AlertKind
      source: string
      principal: string | null
      enabled: boolean
    }) => request('alerts/rules', { data }),
  }
}
