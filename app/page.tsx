"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function extrairCifrasPorSecao(musica) {
  console.log("[v0] Input music:", musica.substring(0, 200) + "...")

  const blocoRegex = /\[(.*?)\]/g
  const romanoRegex =
    /^(I{1,3}V?|IV|V|VI{0,3}|IX|X{1,3}L?|XL|L|LX{0,3}|XC|C{1,3}D?|CD|D|DC{0,3}|CM|M{1,3})(?:\.|:{2,}|={2,}|-+.*?)$/
  const dashRegex = /^-{3,}$/
  const backslashRegex = /^\\{3,}$/
  const linhas = musica.split("\n")
  const secoes = {}
  let secaoAtual = "SEM SEÇÃO"
  let tituloEncontrado = false // Track if title has been found

  console.log("[v0] Total lines:", linhas.length)

  const acordeRegex =
    /(?<![a-zA-Z])([A-G](#|b)?(?:m7M|m7|m6|m9|m11|m13|m|maj7|maj|min|dim|aug|sus[24]?|add\d?|M7|7M|7)?\d*(?:$$[-#b\d+]+$$)?(?:°)?(?:\/[A-G](#|b)?)?)(?![a-zA-Z])/g

  let buffer = []

  for (let i = 0; i < linhas.length; i++) {
    let linha = linhas[i].trimStart()
    console.log("[v0] Processing line", i, ":", linha)

    if (!linha.trim()) {
      continue
    }

    if (!tituloEncontrado && linha.trim()) {
      // Check if this line looks like a title (contains common words, not just chord patterns)
      const hasCommonWords =
        /\b(e|o|a|de|da|do|em|para|com|tu|es|alfa|omega|deus|jesus|senhor|amor|vida|luz|paz|gloria|aleluia)\b/i.test(
          linha,
        )
      const hasMultipleWords = linha.trim().split(/\s+/).length > 1

      if (hasCommonWords || hasMultipleWords) {
        console.log("[v0] Found title:", linha)
        secoes[linha.trim()] = []
        tituloEncontrado = true
        continue
      }
    }

    const matchBackslash = linha.match(backslashRegex)
    if (matchBackslash) {
      console.log("[v0] Found backslash section separator:", matchBackslash[0])
      if (buffer.length > 0) {
        let nomeSecaoFinal = secaoAtual
        let contador = 2
        while (secoes[nomeSecaoFinal]) {
          nomeSecaoFinal = `${secaoAtual} ${contador}`
          contador++
        }
        secoes[nomeSecaoFinal] = alinharCifras(buffer)
        buffer = []
      }
      secaoAtual = matchBackslash[0]
      continue
    }

    const matchDash = linha.match(dashRegex)
    if (matchDash) {
      console.log("[v0] Found dash section separator:", matchDash[0])
      if (buffer.length > 0) {
        let nomeSecaoFinal = secaoAtual
        let contador = 2
        while (secoes[nomeSecaoFinal]) {
          nomeSecaoFinal = `${secaoAtual} ${contador}`
          contador++
        }
        secoes[nomeSecaoFinal] = alinharCifras(buffer)
        buffer = []
      }
      secaoAtual = matchDash[0]
      continue
    }

    const matchRomano = linha.match(romanoRegex)
    if (matchRomano) {
      console.log("[v0] Found roman numeral section:", linha)
      if (buffer.length > 0) {
        let nomeSecaoFinal = secaoAtual
        let contador = 2
        while (secoes[nomeSecaoFinal]) {
          nomeSecaoFinal = `${secaoAtual} ${contador}`
          contador++
        }
        secoes[nomeSecaoFinal] = alinharCifras(buffer)
        buffer = []
      }
      secaoAtual = linha.trim()
      continue
    }

    const matchSecao = linha.match(blocoRegex)
    if (matchSecao) {
      console.log("[v0] Found bracket section:", matchSecao[0])
      if (buffer.length > 0) {
        let nomeSecaoFinal = secaoAtual
        let contador = 2
        while (secoes[nomeSecaoFinal]) {
          nomeSecaoFinal = `${secaoAtual} ${contador}`
          contador++
        }
        secoes[nomeSecaoFinal] = alinharCifras(buffer)
        buffer = []
      }
      secaoAtual = matchSecao[0].replace(/[[\]]/g, "").toUpperCase()
      continue
    }

    linha = linha.replace(/([a-zA-Z0-9)])(?=[A-G](#|b)?)/g, "$1 ")
    const acordes = [...linha.matchAll(acordeRegex)].map((match) => ({
      acorde: match[1],
      index: match.index,
    }))

    if (acordes.length > 0) {
      // Check if this line has a reasonable chord-to-text ratio
      const totalChordChars = acordes.reduce((sum, a) => sum + a.acorde.length, 0)
      const totalLineChars = linha.length
      const chordRatio = totalChordChars / totalLineChars

      // If the line is mostly chords (high ratio) or has clear chord spacing, treat as chords
      if (chordRatio > 0.3 || /\s{2,}/.test(linha)) {
        console.log(
          "[v0] Found chords in line:",
          acordes.map((a) => a.acorde),
        )
        buffer.push({ linhaOriginal: linha, acordes })
      } else {
        console.log("[v0] Skipping line with low chord ratio:", linha)
      }
    }
  }

  if (buffer.length > 0) {
    let nomeSecaoFinal = secaoAtual
    let contador = 2
    while (secoes[nomeSecaoFinal]) {
      nomeSecaoFinal = `${secaoAtual} ${contador}`
      contador++
    }
    secoes[nomeSecaoFinal] = alinharCifras(buffer)
  }

  console.log("[v0] Final sections:", Object.keys(secoes))
  return secoes
}

function alinharCifras(linhas) {
  const espacamentoMinimo = 2
  const maxAcordes = Math.max(...linhas.map((l) => l.acordes.length))
  const matriz = Array.from({ length: linhas.length }, () => Array(maxAcordes).fill(""))

  linhas.forEach((linha, i) => {
    linha.acordes.forEach((acorde, j) => {
      matriz[i][j] = acorde.acorde
    })
  })

  const resultado = matriz.map((l, index) => {
    const acordesNaoVazios = l.filter((acorde) => acorde !== "")
    if (acordesNaoVazios.length === 0) return ""

    return (
      " " +
      acordesNaoVazios
        .map((acorde, index) => {
          if (index === acordesNaoVazios.length - 1) {
            return acorde
          } else {
            const espacosNecessarios = Math.max(espacamentoMinimo, 4 - acorde.length)
            return acorde + " ".repeat(espacosNecessarios)
          }
        })
        .join("")
    )
  })

  return resultado
}

function transporAcorde(acorde, semitons) {
  const notas = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
  return acorde.replace(/([A-G](#|b)?)([^\s/)]+)?/g, (_, nota, alteracao, sufixo = "") => {
    const index = notas.indexOf(nota)
    if (index === -1) return acorde
    const novaNota = notas[(index + semitons + 12) % 12]
    return novaNota + sufixo
  })
}

const extrairApenasAcordes = (conteudo) => {
  const acordeRegex =
    /([A-G](#|b)?(?:m7M|m7|m6|m9|m11|m13|m|maj7|maj|min|dim|aug|sus[24]?|add\d?|M7|7M|7)?\d*(?:$$[-#b\d+]+$$)?(?:°)?(?:\/[A-G](#|b)?)?)/g

  return Object.entries(conteudo)
    .map(([secao, linhas]) => {
      const acordesDaSecao = linhas
        .map((linha) => {
          const acordes = [...linha.matchAll(acordeRegex)].map((match) => match[1])
          return acordes.join(" ")
        })
        .filter((linha) => linha.trim() !== "")

      return acordesDaSecao.length > 0 ? `--- ${secao} ---\n${acordesDaSecao.join("\n")}` : ""
    })
    .filter((secao) => secao !== "")
    .join("\n\n")
}

export default function Home() {
  const [input, setInput] = useState("")
  const [output, setOutput] = useState({})
  const [originalOutput, setOriginalOutput] = useState({}) // Added state to store original output
  const [transposeValue, setTransposeValue] = useState(0)
  const [inputExpanded, setInputExpanded] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showInstallButton, setShowInstallButton] = useState(false)
  const [pwaDebugInfo, setPwaDebugInfo] = useState("")
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    const checkPWAStatus = () => {
      const isStandaloneMode =
        window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true
      setIsStandalone(isStandaloneMode)

      let debugInfo = `PWA Status:\n`
      debugInfo += `- Standalone mode: ${isStandaloneMode}\n`
      debugInfo += `- Service Worker supported: ${"serviceWorker" in navigator}\n`
      debugInfo += `- User Agent: ${navigator.userAgent.includes("iPhone") ? "iPhone" : navigator.userAgent.includes("Android") ? "Android" : "Desktop"}\n`

      setPwaDebugInfo(debugInfo)
      console.log("[v0] PWA Debug Info:", debugInfo)
    }

    checkPWAStatus()

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/api/sw.js") // Updated service worker URL to use route handler
        .then((registration) => {
          console.log("[v0] SW registered: ", registration)
        })
        .catch((registrationError) => {
          console.log("[v0] SW registration failed: ", registrationError)
        })
    }

    const handleBeforeInstallPrompt = (e) => {
      console.log("[v0] beforeinstallprompt event fired")
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstallButton(true)
    }

    const handleAppInstalled = () => {
      console.log("[v0] App installed successfully")
      setShowInstallButton(false)
      setDeferredPrompt(null)
      setIsStandalone(true)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)

    setTimeout(() => {
      if (!showInstallButton && !isStandalone) {
        console.log("[v0] Install prompt not shown after 3 seconds - may need manual installation")
      }
    }, 3000)

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  useEffect(() => {
    if (input.trim()) {
      const resultado = extrairCifrasPorSecao(input)
      setOutput(resultado)
      setOriginalOutput(resultado) // Store original output when input changes
      setTransposeValue(0) // Reset transpose value when new input
    } else {
      setOutput({})
      setOriginalOutput({}) // Clear original output when input is empty
    }
  }, [input])

  const transpor = (valor) => {
    const transposto = Object.fromEntries(
      Object.entries(output).map(([secao, linhas]) => [
        secao,
        linhas.map((linha) =>
          linha.replace(
            /([A-G](#|b)?(?:m7M|m7|m6|m9|m11|m13|m|maj7|maj|min|dim|aug|sus[24]?|add\d?|M7|7M|7)?\d*(?:$$[-#b\d+]+$$)?(?:°)?(?:\/[A-G](#|b)?)?)/g,
            (match) => transporAcorde(match, valor - transposeValue),
          ),
        ),
      ]),
    )
    setOutput(transposto)
    setTransposeValue(valor)
  }

  const salvarComoTxt = (texto, nome = "cifras.txt") => {
    const blob = new Blob([texto], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = nome
    a.click()
    URL.revokeObjectURL(url)
  }

  const toggleInputExpanded = () => {
    setInputExpanded(!inputExpanded)
  }

  const restaurar = () => {
    setOutput(originalOutput)
    setTransposeValue(0)
  }

  const limparTudo = () => {
    setInput("")
    setOutput({})
    setOriginalOutput({})
    setTransposeValue(0)
  }

  const instalarPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === "accepted") {
        setShowInstallButton(false)
      }
      setDeferredPrompt(null)
    }
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-foreground">
            🎶 Reconhecedor de Cifras <span className="text-red-500">🦋</span>
          </h1>
          <p className="text-muted-foreground">Cole sua música com cifras e letras para organizá-las automaticamente</p>
          {process.env.NODE_ENV === "development" && (
            <details className="text-xs text-left bg-gray-100 p-2 rounded">
              <summary>Debug PWA Info</summary>
              <pre>{pwaDebugInfo}</pre>
            </details>
          )}
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Entrada da Música</CardTitle>
              <div className="flex gap-2">
                <Button onClick={limparTudo} variant="ghost" size="sm">
                  🗑️ Limpar
                </Button>
                <Button onClick={toggleInputExpanded} variant="ghost" size="sm">
                  {inputExpanded ? "🔼 Colapsar" : "🔽 Expandir"}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <textarea
              placeholder="Cole aqui a música com cifras e letras..."
              rows={inputExpanded ? 15 : 5}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono resize-none"
              style={{
                height: inputExpanded ? "360px" : "120px",
                WebkitAppearance: "none",
                fontSize: "16px", // Prevents zoom on iOS
              }}
            />
          </CardContent>
        </Card>

        {Object.keys(output).length > 0 && (
          <div className="space-y-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-wrap gap-3">
                  <Button onClick={() => transpor(transposeValue + 1)} variant="outline">
                    🔼 Transpor +1
                  </Button>
                  <Button onClick={() => transpor(transposeValue - 1)} variant="outline">
                    🔽 Transpor -1
                  </Button>
                  <Button onClick={() => salvarComoTxt(extrairApenasAcordes(output))} variant="default">
                    💾 Salvar Tudo
                  </Button>
                  <Button onClick={restaurar} variant="outline">
                    🔄 Restaurar
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Cifras Organizadas</CardTitle>
              </CardHeader>
              <CardContent>
                <textarea
                  value={Object.entries(output)
                    .map(([secao, linhas]) => {
                      const isRomanNumeral =
                        /^(I{1,3}V?|IV|V|VI{0,3}|IX|X{1,3}L?|XL|L|LX{0,3}|XC|C{1,3}D?|CD|D|DC{0,3}|CM|M{1,3})(?:\.|:{2,}|={2,}|-+.*?)$/.test(
                          secao,
                        )
                      const isDashLine = /^-{3,}$/.test(secao)
                      const isBackslashLine = /^\\{3,}$/.test(secao)
                      const isTitle =
                        /\b(e|o|a|de|da|do|em|para|com|tu|es|alfa|omega|deus|jesus|senhor|amor|vida|luz|paz|gloria|aleluia)\b/i.test(
                          secao,
                        ) ||
                        (secao.split(/\s+/).length > 1 &&
                          !secao.includes("[") &&
                          !secao.includes("---") &&
                          !isRomanNumeral)

                      const separator =
                        isRomanNumeral || isDashLine || isBackslashLine ? secao : isTitle ? secao : `--- ${secao} ---`
                      return `${separator}\n${linhas.join("\n")}`
                    })
                    .join("\n\n")}
                  rows={Math.max(10, Object.values(output).flat().length + Object.keys(output).length * 2)}
                  onChange={(e) => {
                    const texto = e.target.value
                    const novoOutput = {}
                    const secoes = texto.split(
                      /^((?:I{1,3}V?|IV|V|VI{0,3}|IX|X{1,3}L?|XL|L|LX{0,3}|XC|C{1,3}D?|CD|D|DC{0,3}|CM|M{1,3})(?:\.|:{2,}|={2,}|-+.*?)|-{3,}|\\{3,}|--- .+ ---)$/gm,
                    )

                    for (let i = 1; i < secoes.length; i += 2) {
                      const nomeSecao = secoes[i].trim().replace(/^--- (.+) ---$/, "$1")
                      const conteudoSecao = secoes[i + 1] ? secoes[i + 1].trim().split("\n") : []
                      if (nomeSecao) {
                        novoOutput[nomeSecao] = conteudoSecao
                      }
                    }

                    setOutput(novoOutput)
                  }}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  className="flex min-h-[400px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono resize-none"
                  style={{
                    WebkitAppearance: "none",
                    fontSize: "16px", // Prevents zoom on iOS
                  }}
                />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
