/**
 * Rutas centralizadas de la API Laravel.
 * Todas las rutas protegidas están bajo el prefijo /v1 (añadido por el cliente).
 */

export const API = {
  // Públicas (sin token)
  auth: {
    login: '/auth/login',
    initialize: '/auth/initialize',
  },
  setup: {
    migrate: '/setup/migrate',
    seed: '/setup/seed',
    status: '/setup/status',
  },
  system: {
    info: '/system/info',
  },

  // Core (multimoneda, módulos, i18n)
  core: {
    currencies: '/core/currencies',
    modules: '/core/modules',
  },

  // Protegidas (con token, prefijo /v1)
  authProtected: {
    logout: '/auth/logout',
    me: '/auth/me',
    createUser: '/auth/create-user',
  },
  users: {
    list: '/users',
    byId: (id: string | number) => `/users/${id}`,
    create: '/users',
    update: (id: string | number) => `/users/${id}`,
    delete: (id: string | number) => `/users/${id}`,
    resetPassword: (id: string | number) => `/users/${id}/reset-password`,
    revokeTokens: (id: string | number) => `/users/${id}/revoke-tokens`,
  },
  profile: {
    get: '/profile',
    update: '/profile',
  },
  settings: {
    get: '/settings',
    update: '/settings',
  },
  roles: {
    list: '/roles',
    byId: (id: string | number) => `/roles/${id}`,
    create: '/roles',
    update: (id: string | number) => `/roles/${id}`,
    toggle: (id: string | number) => `/roles/${id}/toggle`,
    delete: (id: string | number) => `/roles/${id}`,
  },
  permissions: { list: '/permissions' },
  search: '/search',
  auditLogs: { list: '/audit-logs' },
  accountingEntries: {
    list: '/accounting-entries',
    byId: (id: string | number) => `/accounting-entries/${id}`,
    create: '/accounting-entries',
  },
  zones: {
    list: '/zones',
    byId: (id: string | number) => `/zones/${id}`,
  },
  routePlans: {
    list: '/route-plans',
    byId: (id: string | number) => `/route-plans/${id}`,
    create: '/route-plans',
    update: (id: string | number) => `/route-plans/${id}`,
    delete: (id: string | number) => `/route-plans/${id}`,
    dailySchedule: '/route-plans/daily-schedule',
    fromAppointments: '/route-plans/from-appointments',
  },
  setupProtected: {
    complete: '/setup/complete',
    configureSunat: '/setup/configure-sunat',
  },
  ubigeos: {
    regiones: '/ubigeos/regiones',
    provincias: '/ubigeos/provincias',
    distritos: '/ubigeos/distritos',
    search: '/ubigeos/search',
    byId: (id: string | number) => `/ubigeos/${id}`,
  },
  companies: {
    list: '/companies',
    onboarding: '/company-onboardings',
    byId: (id: string | number) => `/companies/${id}`,
    activate: (id: string | number) => `/companies/${id}/activate`,
    toggleProduction: (id: string | number) => `/companies/${id}/toggle-production`,
    branches: (id: string | number) => `/companies/${id}/branches`,
    clients: (id: string | number) => `/companies/${id}/clients`,
    products: (id: string | number) => `/companies/${id}/products`,
    vehicles: (id: string | number) => `/companies/${id}/vehicles`,
    config: (id: string | number) => `/companies/${id}/config`,
    configSection: (id: string | number, section: string) => `/companies/${id}/config/${section}`,
    sunatConfig: (id: string | number) => `/companies/${id}/sunat-config`,
    sunatEnvironment: (id: string | number) => `/companies/${id}/sunat-config/environment`,
    sunatCertificate: (id: string | number) => `/companies/${id}/sunat-config/certificate`,
    greCredentials: (id: string | number) => `/companies/${id}/gre-credentials`,
  },
  branches: {
    list: '/branches',
    byId: (id: string | number) => `/branches/${id}`,
    activate: (id: string | number) => `/branches/${id}/activate`,
    correlatives: (id: string | number) => `/branches/${id}/correlatives`,
  },
  clients: {
    list: '/clients',
    byId: (id: string | number) => `/clients/${id}`,
    activate: (id: string | number) => `/clients/${id}/activate`,
    searchByDocument: '/clients/search-by-document',
    pets: (clientId: string | number) => `/clients/${clientId}/pets`,
    appointments: (clientId: string | number) => `/clients/${clientId}/appointments`,
  },
  products: {
    list: '/products',
    byId: (id: string | number) => `/products/${id}`,
    activate: (id: string | number) => `/products/${id}/activate`,
    lowStock: '/products/low-stock',
    adjustStock: (id: string | number) => `/products/${id}/adjust-stock`,
    uploadImage: (id: string | number) => `/products/${id}/image`,
    deleteImage: (id: string | number) => `/products/${id}/image`,
    kardex: (id: string | number) => `/products/${id}/kardex`,
    batches: (id: string | number) => `/products/${id}/batches`,
  },
  kardex: {
    summary: '/kardex/summary',
    export: '/kardex/export',
  },
  inventoryReports: {
    shrinkage: '/inventory/reports/shrinkage',
    margin: '/inventory/reports/margin',
  },
  batches: {
    expiring: '/inventory/batches/expiring',
    writeOff: (id: string | number) => `/inventory/batches/${id}/write-off`,
  },
  services: {
    list: '/services',
    byId: (id: string | number) => `/services/${id}`,
    activate: (id: string | number) => `/services/${id}/activate`,
  },
  categories: { list: '/categories', byId: (id: string | number) => `/categories/${id}` },
  units: { list: '/units', byId: (id: string | number) => `/units/${id}` },
  areas: { list: '/areas', byId: (id: string | number) => `/areas/${id}` },
  brands: { list: '/brands', byId: (id: string | number) => `/brands/${id}` },
  suppliers: {
    list: '/suppliers',
    byId: (id: string | number) => `/suppliers/${id}`,
    toggleActive: (id: string | number) => `/suppliers/${id}/toggle-active`,
    kpis: '/suppliers/kpis',
  },
  purchaseOrders: {
    list: '/purchase-orders',
    byId: (id: string | number) => `/purchase-orders/${id}`,
    status: (id: string | number) => `/purchase-orders/${id}/status`,
    receive: (id: string | number) => `/purchase-orders/${id}/receive`,
    complete: (id: string | number) => `/purchase-orders/${id}/complete`,
    pay: (id: string | number) => `/purchase-orders/${id}/pay`,
    cancel: (id: string | number) => `/purchase-orders/${id}/cancel`,
    approve: (id: string | number) => `/purchase-orders/${id}/approve`,
    reject: (id: string | number) => `/purchase-orders/${id}/reject`,
    email: (id: string | number) => `/purchase-orders/${id}/email`,
    downloadPdf: (id: string | number) => `/purchase-orders/${id}/download-pdf`,
    invoiceAttachment: (id: string | number) => `/purchase-orders/${id}/invoice-attachment`,
    suggestRestock: '/purchase-orders/suggest-restock',
    fromRestock: '/purchase-orders/from-restock',
    deliveryAlerts: '/purchase-orders/delivery-alerts',
    priceHistory: '/purchase-orders/price-history',
    payables: '/purchase-orders/payables',
    summary: '/purchase-orders/summary',
    settings: '/purchase-orders/settings',
    lookupBarcode: '/purchase-orders/lookup-barcode',
  },
  cashSessions: {
    list: '/cash-sessions',
    current: '/cash-sessions/current',
    daySummary: '/cash-sessions/day-summary',
    open: '/cash-sessions/open',
    close: (id: string | number) => `/cash-sessions/${id}/close`,
  },
  entityTags: {
    list: '/entity-tags',
    syncAuto: '/entity-tags/sync-auto',
    create: '/entity-tags',
    update: (id: string | number) => `/entity-tags/${id}`,
    delete: (id: string | number) => `/entity-tags/${id}`,
    forEntity: (
      entityType: 'pet' | 'client' | 'appointment' | 'service' | 'internal',
      entityId: string | number
    ) => `/entity-tags/${entityType}/${entityId}`,
    attach: (
      entityType: 'pet' | 'client' | 'appointment' | 'service' | 'internal',
      entityId: string | number
    ) => `/entity-tags/${entityType}/${entityId}/attach`,
    detach: (
      entityType: 'pet' | 'client' | 'appointment' | 'service' | 'internal',
      entityId: string | number,
      tagId: string | number
    ) => `/entity-tags/${entityType}/${entityId}/detach/${tagId}`,
    history: (
      entityType: 'pet' | 'client' | 'appointment' | 'service' | 'internal',
      entityId: string | number
    ) => `/entity-tags/${entityType}/${entityId}/history`,
  },
  consents: {
    templates: '/consents/templates',
    templateById: (id: string | number) => `/consents/templates/${id}`,
    list: '/consents',
    issue: '/consents/issue',
    signInPerson: (id: string | number) => `/consents/${id}/sign-in-person`,
    revoke: (id: string | number) => `/consents/${id}/revoke`,
    publicShow: (token: string) => `/public/consents/${token}`,
    publicSign: (token: string) => `/public/consents/${token}/sign`,
  },
  correlatives: {
    syncSunat: (branchId: string | number) => `/branches/${branchId}/correlatives/sync-sunat-config`,
  },
  payments: {
    list: '/payments',
    create: '/payments',
    checkout: '/payments/checkout',
  },
  treasury: {
    receivables: '/treasury/receivables',
    payables: '/treasury/payables',
  },
  paymentGateways: {
    get: (companyId: string | number) => `/companies/${companyId}/payment-gateways`,
    update: (companyId: string | number) => `/companies/${companyId}/payment-gateways`,
    test: (companyId: string | number, gateway: 'mercado_pago' | 'niubiz') =>
      `/companies/${companyId}/payment-gateways/${gateway}/test`,
  },
  reports: {
    sales: '/reports/sales',
    stats: '/reports/stats',
    products: '/reports/products',
    clients: '/reports/clients',
    exportDataset: (dataset: string) => `/reports/export/dataset/${dataset}`,
    exportReport: (reportId: string) => `/reports/export/report/${reportId}`,
  },
  cashMovements: { list: '/cash-movements', byId: (id: string | number) => `/cash-movements/${id}` },
  invoices: {
    list: '/invoices',
    byId: (id: string | number) => `/invoices/${id}`,
    sendSunat: (id: string | number) => `/invoices/${id}/send-sunat`,
    downloadXml: (id: string | number) => `/invoices/${id}/download-xml`,
    downloadPdf: (id: string | number) => `/invoices/${id}/download-pdf`,
  },
  boletas: {
    list: '/boletas',
    byId: (id: string | number) => `/boletas/${id}`,
    sendSunat: (id: string | number) => `/boletas/${id}/send-sunat`,
  },
  dailySummaries: { list: '/daily-summaries', byId: (id: string | number) => `/daily-summaries/${id}` },
  creditNotes: { list: '/credit-notes', byId: (id: string | number) => `/credit-notes/${id}` },
  debitNotes: { list: '/debit-notes', byId: (id: string | number) => `/debit-notes/${id}` },
  retentions: { list: '/retentions', byId: (id: string | number) => `/retentions/${id}` },
  voidedDocuments: { list: '/voided-documents', byId: (id: string | number) => `/voided-documents/${id}` },
  dispatchGuides: { list: '/dispatch-guides', byId: (id: string | number) => `/dispatch-guides/${id}` },
  pets: {
    list: '/pets',
    byId: (id: string | number) => `/pets/${id}`,
  },
  petConfigurations: {
    list: '/pet-configurations',
    all: '/pet-configurations/all',
  },
  publicBooking: {
    config: '/public/booking/config',
    services: '/public/booking/services',
    availability: '/public/booking/availability',
    store: '/public/booking',
    track: (code: string) => `/public/booking/track/${encodeURIComponent(code)}`,
    /** Multi-tenant: /public/booking/{slug}/... */
    forSlug: (slug: string) => {
      const s = encodeURIComponent(slug.trim().toLowerCase());
      return {
        config: `/public/booking/${s}/config`,
        services: `/public/booking/${s}/services`,
        availability: `/public/booking/${s}/availability`,
        store: `/public/booking/${s}`,
        track: (code: string) => `/public/booking/${s}/track/${encodeURIComponent(code)}`,
      };
    },
  },
  booking: {
    availability: '/booking/availability',
  },
  publicChat: {
    config: '/public/chat/config',
    start: '/public/chat/start',
    messages: (token: string) => `/public/chat/${encodeURIComponent(token)}/messages`,
  },
  chat: {
    settings: '/chat/settings',
    conversations: '/chat/conversations',
    conversation: (id: string | number) => `/chat/conversations/${id}`,
    reply: (id: string | number) => `/chat/conversations/${id}/messages`,
    read: (id: string | number) => `/chat/conversations/${id}/read`,
    close: (id: string | number) => `/chat/conversations/${id}/close`,
  },
  growth: {
    overview: '/reports/growth/overview',
    trends: '/reports/growth/appointment-trends',
    geographic: '/reports/growth/geographic',
    segmentation: '/reports/growth/segmentation',
    mobilePatterns: '/reports/growth/mobile-patterns',
  },
  driver: {
    day: '/driver/day',
  },
  appointments: {
    list: '/appointments',
    byId: (id: string | number) => `/appointments/${id}`,
    reschedule: (id: string | number) => `/appointments/${id}/reschedule`,
    changeStatus: (id: string | number) => `/appointments/${id}/change-status`,
    sendReminder: (id: string | number) => `/appointments/${id}/send-reminder`,
    confirm: (id: string | number) => `/appointments/${id}/confirm`,
    registerPayment: (id: string | number) => `/appointments/${id}/register-payment`,
    billingPreview: (id: string | number) => `/appointments/${id}/billing-preview`,
    issueDocument: (id: string | number) => `/appointments/${id}/issue-document`,
    documentCorrectionOptions: (id: string | number) => `/appointments/${id}/document-correction-options`,
    voidDocument: (id: string | number) => `/appointments/${id}/void-document`,
    creditNote: (id: string | number) => `/appointments/${id}/credit-note`,
  },
  vehicles: {
    list: '/vehicles',
    byId: (id: string | number) => `/vehicles/${id}`,
    maintenances: {
      list: '/vehicle-maintenances',
      byId: (id: string | number) => `/vehicle-maintenances/${id}`,
      byVehicle: (vehicleId: string | number) => `/vehicles/${vehicleId}/maintenances`,
    },
    expenses: {
      list: '/vehicle-expenses',
      byId: (id: string | number) => `/vehicle-expenses/${id}`,
      byVehicle: (vehicleId: string | number) => `/vehicles/${vehicleId}/expenses`,
    },
    services: {
      list: '/vehicle-services',
      byId: (id: string | number) => `/vehicle-services/${id}`,
      byVehicle: (vehicleId: string | number) => `/vehicles/${vehicleId}/services`,
      sendToMaintenance: (id: string | number) => `/vehicle-services/${id}/send-to-maintenance`,
      complete: (id: string | number) => `/vehicle-services/${id}/complete`,
    },
    alerts: '/vehicle-alerts',
    inspectionTemplates: {
      list: '/vehicle-inspection-templates',
      store: '/vehicle-inspection-templates',
      restore: '/vehicle-inspection-templates/restore',
    },
    inspections: {
      list: '/vehicle-inspections',
      byId: (id: string | number) => `/vehicle-inspections/${id}`,
      byVehicle: (vehicleId: string | number) => `/vehicles/${vehicleId}/inspections`,
    },
    coverageRules: {
      availableVehicles: '/vehicle-coverage-rules/available-vehicles',
      byVehicle: (vehicleId: string | number) => `/vehicles/${vehicleId}/coverage-rules`,
      byId: (id: string | number) => `/vehicle-coverage-rules/${id}`,
    },
  },
  vehicleConfigurations: {
    all: '/vehicle-configurations/all',
    store: '/vehicle-configurations',
  },
  medicalRecords: {
    list: '/medical-records',
    byId: (id: string | number) => `/medical-records/${id}`,
    byPet: (petId: string | number) => `/pets/${petId}/medical-records`,
    byClient: (clientId: string | number) => `/clients/${clientId}/medical-records`,
  },
  notifications: {
    list: '/notifications',
    markAllRead: '/notifications/mark-all-read',
    markRead: (id: string | number) => `/notifications/${id}/read`,
    delete: (id: string | number) => `/notifications/${id}`,
  },
} as const;
