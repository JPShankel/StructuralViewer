param(
  [string]$Owner = "Hedral",
  [string]$Username = $env:GITHUB_USERNAME,
  [string]$Token = $env:GITHUB_PAT
)

if ([string]::IsNullOrWhiteSpace($Username)) {
  Write-Host "Set GITHUB_USERNAME to your GitHub username, or pass -Username."
  exit 1
}

if ([string]::IsNullOrWhiteSpace($Token)) {
  Write-Host "Missing GITHUB_PAT. Create a PAT (classic) with scopes:"
  Write-Host "  - read:packages"
  Write-Host "  - write:packages"
  Write-Host "  - repo (required for private repositories)"
  Write-Host "Then set GITHUB_PAT and re-run this script."
  Write-Host "Docs: https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-nuget-registry"
  exit 1
}

Write-Host "GITHUB_PAT is set for owner '$Owner' and user '$Username'."
Write-Host "Next step: add the GitHub Packages NuGet source and publish."

