# Pumpfun Supabase Filter Script

Standalone TypeScript script that queries the `tokens` table used by `Pumpfun-token-AllData-backend` directly via the Supabase JS client. You can run it locally, pass in any filter ranges, and receive the exact JSON stored in Supabase—no backend endpoint required.

## Setup

1. From this `Script-Json` folder run:
   ```bash
   npm install
   ```
2. Provide Supabase credentials (same ones used by the backend) via environment variables. Create a `.env` file or export them in your shell:
   ```
   SUPABASE_URL=...
   SUPABASE_ANON_KEY=... # or SUPABASE_SERVICE_ROLE_KEY
   ```

## Usage

```bash
npx ts-node fetchFromSupabase.ts [filters.json]
```

- If you supply a JSON file path, the file must contain a `FilterOptions` object. Ranges are expressed with `{ "min": value, "max": value }`.
- If you omit the file path, the script uses `DEFAULT_FILTERS` embedded in `fetchFromSupabase.ts`, which already demonstrates filtering on ATH USD, Current USD Market Cap, Volume, Buy Counts, Sell Counts, FDV, Liquidity USD, Holders Count, and Total Pairs.

### Sample filter file

Copy `filters.example.json` and tweak any of the ranges:

```bash
cp filters.example.json my-filters.json
npx ts-node fetchFromSupabase.ts my-filters.json
```

### Output

Successful execution prints the filtered rows as raw JSON (exactly what Supabase returns). If Supabase returns an error, it is printed with details and the process exits with a non-zero code.

## Reuse in other scripts

Import `getFilteredTokens` from `fetchFromSupabase.ts` to reuse the filter builder programmatically.

