param([int]$Port = 17777)
Set-Location $PSScriptRoot
# Windows-ROOT lets Java trust the same certificates as Windows (needed behind antivirus/proxy TLS inspection).
java "-Djavax.net.ssl.trustStoreType=Windows-ROOT" -cp out tracker.Main $Port
