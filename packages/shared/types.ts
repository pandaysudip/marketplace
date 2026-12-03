export type Field = { key: string; label: string; type: 'text' | 'number' | 'select'; options?: string[] };
export type AppConfig = { site: 'books' | 'vehicles'; name: string; accent: string; bg: string; text: string; placeholder: string; fields: Field[] };
