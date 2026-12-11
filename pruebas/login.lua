local i = 0
request = function()
  i = i + 1
  local u = tostring(10000000 + ((i * 7 + math.random(0, 6)) % 5000))
  return wrk.format("POST", "/api/auth/login", {["Content-Type"] = "application/json"}, '{"usuario":"' .. u .. '","clave":"Clave2026x"}')
end
