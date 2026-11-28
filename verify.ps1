# SafeRoute Navigator - Live API Test
param()
$b = "http://localhost:5000/api/v1"
$pass = 0; $fail = 0

function Run-Test([string]$Name, [scriptblock]$Block) {
    try {
        $result = & $Block
        if ($result -eq $true) {
            Write-Host "[PASS] $Name" -ForegroundColor Green
            $script:pass++
        } else {
            Write-Host "[FAIL] $Name  =>  $result" -ForegroundColor Red
            $script:fail++
        }
    } catch {
        Write-Host "[FAIL] $Name  =>  $($_.Exception.Message)" -ForegroundColor Red
        $script:fail++
    }
}

Write-Host ""
Write-Host "=== SafeRoute Navigator - Live API Tests ===" -ForegroundColor Cyan
Write-Host "Backend: $b" -ForegroundColor Gray
Write-Host ""

# 1. Health check
Run-Test "GET /health" {
    $r = Invoke-RestMethod "$b/health" -TimeoutSec 5
    if ($r.status -eq "success" -and $r.data.status -eq "healthy") { return $true }
    return "status=$($r.status)"
}

# 2. Geocode: Vijayawada
Run-Test "GET /geocode/search?q=Vijayawada" {
    $r = Invoke-RestMethod "$b/geocode/search?q=Vijayawada" -TimeoutSec 15
    if ($r.status -eq "success" -and $r.data.Count -gt 0) {
        $top = $r.data[0].display_name
        Write-Host "   -> $($top.Substring(0, [Math]::Min(70,$top.Length)))" -ForegroundColor DarkGray
        return $true
    }
    return "count=$($r.data.Count) status=$($r.status)"
}
Start-Sleep -Seconds 1

# 3. Geocode: JNTU
Run-Test "GET /geocode/search?q=JNTU" {
    $r = Invoke-RestMethod "$b/geocode/search?q=JNTU" -TimeoutSec 15
    if ($r.status -eq "success" -and $r.data.Count -gt 0) {
        $top = $r.data[0].display_name
        Write-Host "   -> $($top.Substring(0, [Math]::Min(70,$top.Length)))" -ForegroundColor DarkGray
        return $true
    }
    return "count=$($r.data.Count)"
}
Start-Sleep -Seconds 1

# 4. Geocode: Benz Circle
Run-Test "GET /geocode/search?q=Benz Circle" {
    $r = Invoke-RestMethod "$b/geocode/search?q=Benz+Circle" -TimeoutSec 15
    if ($r.status -eq "success" -and $r.data.Count -gt 0) {
        $top = $r.data[0].display_name
        Write-Host "   -> $($top.Substring(0, [Math]::Min(70,$top.Length)))" -ForegroundColor DarkGray
        return $true
    }
    return "count=$($r.data.Count)"
}
Start-Sleep -Seconds 1

# 5. Geocode: Hospital Vijayawada
Run-Test "GET /geocode/search?q=Hospital Vijayawada" {
    $r = Invoke-RestMethod "$b/geocode/search?q=Hospital+Vijayawada" -TimeoutSec 15
    if ($r.status -eq "success" -and $r.data.Count -gt 0) {
        $top = $r.data[0].display_name
        Write-Host "   -> $($top.Substring(0, [Math]::Min(70,$top.Length)))" -ForegroundColor DarkGray
        return $true
    }
    return "count=$($r.data.Count)"
}
Start-Sleep -Seconds 1

# 6. Geocode: Visakhapatnam
Run-Test "GET /geocode/search?q=Visakhapatnam" {
    $r = Invoke-RestMethod "$b/geocode/search?q=Visakhapatnam" -TimeoutSec 15
    if ($r.status -eq "success" -and $r.data.Count -gt 0) {
        $top = $r.data[0].display_name
        Write-Host "   -> $($top.Substring(0, [Math]::Min(70,$top.Length)))" -ForegroundColor DarkGray
        return $true
    }
    return "count=$($r.data.Count)"
}
Start-Sleep -Seconds 1

# 7. Empty query -> 400
Run-Test "GET /geocode/search?q= (empty) returns 400" {
    try {
        Invoke-RestMethod "$b/geocode/search?q=" -TimeoutSec 5 | Out-Null
        return "Expected 400 but got 200"
    } catch {
        $code = $_.Exception.Response.StatusCode.value__
        if ($code -eq 400) { return $true }
        return "Expected 400 got $code"
    }
}

# 8. Reverse geocode - Vijayawada center
Run-Test "GET /geocode/reverse (Vijayawada 16.5062,80.648)" {
    $r = Invoke-RestMethod "$b/geocode/reverse?lat=16.5062&lon=80.648" -TimeoutSec 15
    if ($r.status -eq "success" -and $r.data.display_name) {
        $top = $r.data.display_name
        Write-Host "   -> $($top.Substring(0, [Math]::Min(70,$top.Length)))" -ForegroundColor DarkGray
        return $true
    }
    return "no display_name"
}

# 9. Reverse geocode - invalid -> 400
Run-Test "GET /geocode/reverse lat=999,lon=999 returns 400" {
    try {
        Invoke-RestMethod "$b/geocode/reverse?lat=999&lon=999" -TimeoutSec 5 | Out-Null
        return "Expected 400 but got 200"
    } catch {
        $code = $_.Exception.Response.StatusCode.value__
        if ($code -eq 400) { return $true }
        return "Expected 400 got $code"
    }
}

# 10. Route calculation
Run-Test "POST /routes (Vijayawada to Benz Circle)" {
    $body = '{"source":[16.5062,80.6480],"destination":[16.5193,80.6305]}'
    $r = Invoke-RestMethod "$b/routes" -Method POST -Body $body -ContentType "application/json" -TimeoutSec 20
    if ($r.status -eq "success") {
        $routes = $r.data
        if ($null -ne $routes -and $routes.Count -gt 0) {
            Write-Host "   -> $($routes.Count) routes | '$($routes[0].name)' score=$($routes[0].safetyScore)" -ForegroundColor DarkGray
            return $true
        }
        return "no routes in response"
    }
    return "status=$($r.status)"
}

# 11. Frontend 5173 is alive
Run-Test "Frontend http://localhost:5173/ returns 200" {
    $r = Invoke-WebRequest "http://localhost:5173/" -UseBasicParsing -TimeoutSec 8
    if ($r.StatusCode -eq 200) { return $true }
    return "code=$($r.StatusCode)"
}

# 12. Vite proxy forwards to backend
Run-Test "Vite proxy: GET http://localhost:5173/api/v1/health" {
    $r = Invoke-RestMethod "http://localhost:5173/api/v1/health" -TimeoutSec 8
    if ($r.status -eq "success") { return $true }
    return "status=$($r.status)"
}

# 13. Journey share
Run-Test "POST /journeys/share and GET /journeys/:id" {
    $shareBody = '{"routeId":"r1","routes":[{"id":"r1","name":"Safest Route","safetyScore":75}]}'
    $shareResp = Invoke-RestMethod "$b/journeys/share" -Method POST -Body $shareBody -ContentType "application/json" -TimeoutSec 8
    $jid = $shareResp.data.id
    if (-not $jid) { return "No journey ID returned" }
    $getResp = Invoke-RestMethod "$b/journeys/$jid" -Method GET -TimeoutSec 8
    if ($getResp.status -eq "success") {
        Write-Host "   -> Journey ID: $jid" -ForegroundColor DarkGray
        return $true
    }
    return "GET status=$($getResp.status)"
}

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
$total = $pass + $fail
Write-Host "Total: $total  |  PASS: $pass  |  FAIL: $fail" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
if ($fail -gt 0) { exit 1 } else { exit 0 }
