/// <reference path="./global.d.ts" />

import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'

type SupabaseRow = Record<string, unknown>
type TokenQuery = any

type RangeFilter<T> = {
    min?: T
    max?: T
}

export interface FilterOptions {
    mint?: string
    name?: string
    symbol?: string
    creator?: string
    category?: string
    launched_platform?: string
    bonding_complete?: boolean
    migrated?: boolean
    dev_migrated?: boolean
    ath_usd?: RangeFilter<number>
    current_usd_market_cap?: RangeFilter<number>
    volume?: RangeFilter<number>
    liquidity_usd?: RangeFilter<number>
    buys_count?: RangeFilter<number>
    sells_count?: RangeFilter<number>
    holders_count?: RangeFilter<number>
    total_pairs?: RangeFilter<number>
    fdv?: RangeFilter<number>
    pf_dev_count?: RangeFilter<number>
    created_at?: RangeFilter<string>
    complete_at?: RangeFilter<string>
    created_timestamp?: RangeFilter<string>
}

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing Supabase configuration. Please set SUPABASE_URL and SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY).')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

function loadFiltersFromFile(): FilterOptions {
    try {
        // Get the directory of the current file
        const currentDir = dirname(__filename)
        const filterPath = join(currentDir, 'filter.json')
        const filterContent = readFileSync(filterPath, 'utf-8')
        const filters = JSON.parse(filterContent) as FilterOptions
        return filters
    } catch (error) {
        console.error('❌ Error loading filter.json:', error instanceof Error ? error.message : error)
        console.error('Using empty filters as fallback')
        return {}
    }
}

const DEFAULT_FILTERS: FilterOptions = loadFiltersFromFile()

function applyRangeFilter(query: TokenQuery, column: string, range?: RangeFilter<number | string | Date>): TokenQuery {
    if (range?.min !== undefined && range.min !== null && range.min !== '') {
        query = query.gte(column, range.min)
    }
    if (range?.max !== undefined && range.max !== null && range.max !== '') {
        query = query.lte(column, range.max)
    }
    return query
}

function applyNumericRangeFilterInMemory(
    data: SupabaseRow[],
    column: string,
    range?: RangeFilter<number>
): SupabaseRow[] {
    if (!range || (range.min === undefined && range.max === undefined)) {
        return data
    }

    const filtered = data.filter((row) => {
        const value = row[column]
        if (value === null || value === undefined || value === '') {
            return false
        }

        // Convert string to number for comparison
        const numValue = typeof value === 'string' ? parseFloat(value) : Number(value)
        if (isNaN(numValue)) {
            return false
        }

        if (range.min !== undefined && numValue < range.min) {
            return false
        }
        if (range.max !== undefined && numValue > range.max) {
            return false
        }

        return true
    })

    // console.log(filtered, "filtered")
    return filtered
}

function applyEqualityFilterInMemory<T>(
    data: SupabaseRow[],
    column: string,
    value?: T
): SupabaseRow[] {
    if (value === undefined || value === null || value === '') {
        return data
    }

    return data.filter((row) => {
        const rowValue = row[column]
        return rowValue === value
    })
}

function applyLikeFilterInMemory(
    data: SupabaseRow[],
    column: string,
    value?: string
): SupabaseRow[] {
    const trimmed = typeof value === 'string' ? value.trim() : ''
    if (!trimmed) {
        return data
    }

    const lowerValue = trimmed.toLowerCase()
    return data.filter((row) => {
        const rowValue = row[column]
        if (rowValue === null || rowValue === undefined) {
            return false
        }
        const strValue = String(rowValue).toLowerCase()
        return strValue.includes(lowerValue)
    })
}

function transformTokenData(data: SupabaseRow[]): SupabaseRow[] {
    return data.map((row) => {
        // Convert ath_usd to number and multiply by 10000000000
        let ath_usd = row.ath_usd
        if (ath_usd !== null && ath_usd !== undefined && ath_usd !== '') {
            const numValue = typeof ath_usd === 'string' ? parseFloat(ath_usd) : Number(ath_usd)
            if (!isNaN(numValue)) {
                ath_usd = numValue * 10000000000
            } else {
                ath_usd = null
            }
        } else {
            ath_usd = null
        }

        // Return only the specified fields
        return {
            mint: row.mint ?? null,
            name: row.name ?? null,
            symbol: row.symbol ?? null,
            creator: row.creator ?? null,
            created_at: row.created_at ?? null,
            complete_at: row.complete_at ?? null,
            ath_usd: ath_usd,
            current_usd_market_cap: row.current_usd_market_cap ?? null,
            bonding_complete: row.bonding_complete ?? null,
            buys_count: row.buys_count ?? null,
            sells_count: row.sells_count ?? null,
            liquidity_usd: row.liquidity_usd ?? null,
            holders_count: row.holders_count ?? null,
        }
    })
}

export async function getAllTokens(filters: FilterOptions = DEFAULT_FILTERS): Promise<SupabaseRow[]> {
    const query = supabase.from('tokens').select('*')
    const { data, error } = await query


    if (error) {
        console.error('❌ Supabase query failed:', error.message)
        if (error.details) {
            console.error('Details:', error.details)
        }
        process.exit(1)
    }

    let result = data ?? []

    // Apply equality filters
    result = applyEqualityFilterInMemory(result, 'mint', filters.mint)
    result = applyEqualityFilterInMemory(result, 'creator', filters.creator)
    result = applyEqualityFilterInMemory(result, 'launched_platform', filters.launched_platform)
    result = applyEqualityFilterInMemory(result, 'bonding_complete', filters.bonding_complete)
    result = applyEqualityFilterInMemory(result, 'migrated', filters.migrated)
    result = applyEqualityFilterInMemory(result, 'dev_migrated', filters.dev_migrated)

    // Apply like filters
    result = applyLikeFilterInMemory(result, 'name', filters.name)
    result = applyLikeFilterInMemory(result, 'symbol', filters.symbol)
    result = applyLikeFilterInMemory(result, 'category', filters.category)

    // Apply numeric range filters in memory (for columns stored as strings in Supabase)
    result = applyNumericRangeFilterInMemory(result, 'ath_usd', filters.ath_usd)
    result = applyNumericRangeFilterInMemory(result, 'current_usd_market_cap', filters.current_usd_market_cap)
    result = applyNumericRangeFilterInMemory(result, 'volume', filters.volume)
    result = applyNumericRangeFilterInMemory(result, 'liquidity_usd', filters.liquidity_usd)
    result = applyNumericRangeFilterInMemory(result, 'buys_count', filters.buys_count)
    result = applyNumericRangeFilterInMemory(result, 'sells_count', filters.sells_count)
    result = applyNumericRangeFilterInMemory(result, 'holders_count', filters.holders_count)
    result = applyNumericRangeFilterInMemory(result, 'total_pairs', filters.total_pairs)
    result = applyNumericRangeFilterInMemory(result, 'fdv', filters.fdv)
    result = applyNumericRangeFilterInMemory(result, 'pf_dev_count', filters.pf_dev_count)

    // Transform and filter the results to only include specified fields
    result = transformTokenData(result)

    return result
}

async function main(): Promise<void> {
    const tokens = await getAllTokens()
    
    // Save results to Results.json
    try {
        const currentDir = dirname(__filename)
        const resultsPath = join(currentDir, 'Results.json')
        const jsonOutput = JSON.stringify(tokens, null, 2)
        writeFileSync(resultsPath, jsonOutput, 'utf-8')
        console.log(`✅ Results saved to Results.json (${tokens.length} tokens)`)
    } catch (error) {
        console.error('❌ Error saving Results.json:', error instanceof Error ? error.message : error)
        process.exit(1)
    }
}

if (require.main === module) {
    main().catch((err) => {
        console.error('❌ Unexpected error:', err instanceof Error ? err.message : err)
        process.exit(1)
    })
}

