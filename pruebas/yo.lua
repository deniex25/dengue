-- cada conexión usa el token de un usuario distinto
local toks = {}
for line in io.lines("tokens.txt") do toks[#toks+1] = line end
local i = 0
setup = function(thread) end
request = function()
  i = i + 1
  local t = toks[(i % #toks) + 1]
  return wrk.format("GET", "/api/auth/yo", {["Authorization"] = "Bearer " .. t})
end
