# Supabase CLI wrapper using Docker
# Usage: .\supabase-cli.ps1 [supabase-command] [args...]
# Example: .\supabase-cli.ps1 --version
# Example: .\supabase-cli.ps1 status
# Example: .\supabase-cli.ps1 db push

$workDir = Get-Location
docker run --rm -v "${workDir}:/workspace" -w /workspace supabase/cli $args
