declare module '@supabase/supabase-js' {
  export interface SupabaseQueryBuilder extends Promise<{ data: any, error: any }> {
    select(columns?: string): SupabaseQueryBuilder
    eq(column: string, value: string | number | boolean): SupabaseQueryBuilder
    gte(column: string, value: string | number | boolean): SupabaseQueryBuilder
    lte(column: string, value: string | number | boolean): SupabaseQueryBuilder
    like(column: string, pattern: string): SupabaseQueryBuilder
  }

  export type SupabaseClientLike = {
    from(table: string): SupabaseQueryBuilder
  }

  export function createClient<
    Database = any,
    SchemaName extends string = string
  >(supabaseUrl: string, supabaseKey: string): SupabaseClientLike
}

declare module 'node:fs' {
  export function readFileSync(path: string, options?: { encoding?: BufferEncoding } | BufferEncoding): string
  export function writeFileSync(path: string, data: string, options?: { encoding?: BufferEncoding } | BufferEncoding): void
  export function existsSync(path: string): boolean
}

declare module 'node:path' {
  export function resolve(...paths: string[]): string
  export function dirname(path: string): string
  export function join(...paths: string[]): string
}

declare module '*.json' {
  const value: any
  export default value
}

declare const process: {
  env: Record<string, string | undefined>
  argv: string[]
  exit(code?: number): never
}

declare const require: {
  main?: { filename?: string }
}

declare const module: {
  filename?: string
}

declare const __dirname: string
declare const __filename: string

