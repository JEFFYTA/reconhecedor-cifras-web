"use client"

import { useState, useEffect, useRef } from "react"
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
  const [songTitle, setSongTitle] = useState("")
  const [saveFolder, setSaveFolder] = useState("default")
  const [listFolder, setListFolder] = useState("default")
  const [savedFiles, setSavedFiles] = useState<string[]>([])
  const [folders, setFolders] = useState<string[]>([])
  const [newFolder, setNewFolder] = useState("")
  const [showNewFolder, setShowNewFolder] = useState(false)
  const [showSaveFolderPicker, setShowSaveFolderPicker] = useState(false)
  const [showListFolderPicker, setShowListFolderPicker] = useState(false)
  const [showFolderTitles, setShowFolderTitles] = useState(false) // legacy; no longer used for rendering
  const [selectedTitle, setSelectedTitle] = useState<string | null>(null)
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({})
  const [folderFiles, setFolderFiles] = useState<Record<string, string[]>>({})
  const [currentSongFolder, setCurrentSongFolder] = useState<string | null>(null)
  const [currentSongIndex, setCurrentSongIndex] = useState<number>(-1)
  const [organizedFullscreen, setOrganizedFullscreen] = useState(false)
  const organizedRef = useRef<HTMLTextAreaElement | null>(null)
  const newFolderRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    // Evita registrar Service Worker durante o desenvolvimento para não interferir no HMR
    if (process.env.NODE_ENV !== "production") {
      return
    }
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
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstallButton(true)
    }

    const handleAppInstalled = () => {
      setShowInstallButton(false)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)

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

  // Removida persistência automática da transposição; apenas "Salvar" mantém alterações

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

  const salvarNoServidor = async () => {
    try {
      const filenameRaw = songTitle?.trim()
      if (!filenameRaw) {
        alert("Informe um título antes de salvar.")
        return
      }
      const filename = filenameRaw
      // Garante que usamos o texto mais recente do painel organizado,
      // mesmo que o estado ainda não tenha sido atualizado no último onChange.
      const organizedTextNow = organizedRef.current?.value ?? ""
      const outputToSave = organizedTextNow ? parseOrganizedText(organizedTextNow) : output
      // Não altera o estado de output ao salvar; mantém o painel como está
      let combinedText = Object.entries(outputToSave)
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
            (secao.split(/\s+/).length > 1 && !secao.includes("[") && !secao.includes("---") && !isRomanNumeral)

          const separator =
            isRomanNumeral || isDashLine || isBackslashLine ? secao : isTitle ? secao : `--- ${secao} ---`
          return `${separator}\n${linhas.join("\n")}`
        })
        .join("\n\n")

      // Se o parser não encontrou seções mas há texto no painel, salvar o texto bruto.
      if (!combinedText.trim() && organizedTextNow.trim()) {
        combinedText = organizedTextNow.trim()
      }

      if (!combinedText.trim()) {
        alert("Conteúdo vazio — edite as cifras antes de salvar.")
        return
      }

      // Verifica existência prévia para confirmar sobrescrita
      const targetFolder = saveFolder || "default"
      try {
        const listRes = await fetch(`/api/musicas?folder=${encodeURIComponent(targetFolder)}`)
        const listData = await listRes.json()
        if (listRes.ok && Array.isArray(listData.files)) {
          const safeName = sanitizeNameClient(filename)
          const exists = listData.files.some((f: string) => f === `${safeName}.txt` || f === `${safeName}.json`)
          if (exists) {
            const ok = confirm(`O arquivo "${safeName}.txt" já existe em "${targetFolder}". Deseja sobrescrever?`)
            if (!ok) return
          }
        }
      } catch {
        // Ignora erros de listagem para não bloquear o salvamento
      }

      const res = await fetch("/api/musicas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: saveFolder, filename, content: combinedText, ext: "txt" }),
      })
      const data = await res.json()
      if (res.ok && data?.ok) {
        alert(`Salvo em ${data.path}`)
        // Atualiza automaticamente o painel de pastas após salvar
        await listarPastas()
        // Se a pasta listada for a mesma onde salvamos, atualiza os títulos
        if ((listFolder || "default") === (saveFolder || "default")) {
          await listarArquivos()
        }
        // Atualiza a lista inline da pasta salva, se estiver expandida
        if (expandedFolders[saveFolder]) {
          await listarArquivosDaPasta(saveFolder)
        }
        // Mantém a cifra aberta e devolve o foco ao painel organizado
        setTimeout(() => {
          organizedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
          organizedRef.current?.focus()
        }, 0)
      } else {
        alert(`Falha ao salvar: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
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

  // Helper: sanitiza nomes como no backend para prever colisões
  const sanitizeNameClient = (input: string | null | undefined): string => {
    const base = (input ?? "").toString().trim().toLowerCase()
    const cleaned = base.replace(/[^a-z0-9\-_.\s]/gi, "")
    return cleaned.replace(/\s+/g, "-") || "default"
  }

  // Helper: usa a mesma lógica do onChange do painel organizado para gerar o output
  const parseOrganizedText = (texto: string) => {
    const novoOutput: Record<string, string[]> = {}
    const secoes = String(texto).split(
      /^((?:I{1,3}V?|IV|V|VI{0,3}|IX|X{1,3}L?|XL|L|LX{0,3}|XC|C{1,3}D?|CD|D|DC{0,3}|CM|M{1,3})(?:\.|:{2,}|={2,}|-+.*?)|-{3,}|\\{3,}|--- .+ ---)$/gm,
    )

    for (let i = 1; i < secoes.length; i += 2) {
      const nomeSecao = secoes[i].trim().replace(/^--- (.+) ---$/, "$1")
      const conteudoSecao = secoes[i + 1] ? secoes[i + 1].trim().split("\n") : []
      if (nomeSecao) {
        novoOutput[nomeSecao] = conteudoSecao
      }
    }

    return novoOutput
  }

  const listarArquivos = async () => {
    try {
      const res = await fetch(`/api/musicas?folder=${encodeURIComponent(listFolder || "default")}`)
      const data = await res.json()
      if (res.ok) {
        setSavedFiles(data.files || [])
      } else {
        // Trata pasta inexistente sem ruído de alerta
        if (res.status === 404) {
          setSavedFiles([])
        } else {
          setSavedFiles([])
          alert(`Falha ao listar: ${data?.error || res.statusText}`)
        }
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  // Obtém a lista de arquivos de uma pasta, usando estados atuais ou buscando se necessário
  const getFilesForFolder = async (folder: string): Promise<string[]> => {
    const target = folder || "default"
    if (target === (listFolder || "default")) {
      if (savedFiles && savedFiles.length) return savedFiles
      try {
        const res = await fetch(`/api/musicas?folder=${encodeURIComponent(target)}`)
        const data = await res.json()
        if (res.ok) {
          setSavedFiles(data.files || [])
          return data.files || []
        }
      } catch {}
      return []
    }
    const cached = folderFiles[target]
    if (cached && cached.length) return cached
    try {
      const res = await fetch(`/api/musicas?folder=${encodeURIComponent(target)}`)
      const data = await res.json()
      if (res.ok) {
        setFolderFiles((prev) => ({ ...prev, [target]: data.files || [] }))
        return data.files || []
      }
    } catch {}
    return []
  }

  const abrirPrimeiraDaPasta = async (folder: string) => {
    const files = await getFilesForFolder(folder)
    if (files.length > 0) {
      await abrirArquivoDaPasta(folder, files[0])
      setCurrentSongFolder(folder || "default")
      setCurrentSongIndex(0)
    } else {
      alert("Nenhuma música nessa pasta.")
    }
  }

  const navegarNaPasta = async (direction: "next" | "prev") => {
    const folder = currentSongFolder || listFolder || "default"
    const files = await getFilesForFolder(folder)
    if (!files.length) return
    let idx = currentSongIndex
    if (idx < 0) {
      const txt = `${songTitle}.txt`
      const json = `${songTitle}.json`
      idx = files.findIndex((f) => f === txt || f === json)
    }
    if (idx < 0) idx = 0
    const newIdx = direction === "next" ? (idx + 1) % files.length : (idx - 1 + files.length) % files.length
    await abrirArquivoDaPasta(folder, files[newIdx])
    setCurrentSongFolder(folder)
    setCurrentSongIndex(newIdx)
  }

  // Lista arquivos de uma pasta específica (para expansão inline)
  const listarArquivosDaPasta = async (folder: string) => {
    try {
      const res = await fetch(`/api/musicas?folder=${encodeURIComponent(folder || "default")}`)
      const data = await res.json()
      if (res.ok) {
        setFolderFiles((prev) => ({ ...prev, [folder]: data.files || [] }))
      } else {
        setFolderFiles((prev) => ({ ...prev, [folder]: [] }))
        if (res.status !== 404) {
          alert(`Falha ao listar: ${data?.error || res.statusText}`)
        }
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  const abrirArquivo = async (fileName: string) => {
    try {
      const match = fileName.match(/^(.+)\.(txt|json)$/)
      const title = match ? match[1] : fileName
      const ext = match ? match[2] : "txt"
      const res = await fetch(`/api/musicas/item?folder=${encodeURIComponent(listFolder || "default")}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`)
      const data = await res.json()
      if (res.ok && data?.content) {
        const texto = String(data.content)
        const resultado = extrairCifrasPorSecao(texto)
        setOutput(resultado)
        setOriginalOutput(resultado)
        setSongTitle(title)
        const folderCtx = (listFolder || "default")
        setCurrentSongFolder(folderCtx)
        // Atualiza índice atual conforme a lista de arquivos carregada
        const idx = (savedFiles || []).findIndex((f) => f === fileName)
        setCurrentSongIndex(idx >= 0 ? idx : 0)
        // Não reaplica transposição automaticamente ao abrir
        setTransposeValue(0)
        setTimeout(() => {
          organizedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
          organizedRef.current?.focus()
        }, 0)
      } else {
        alert(`Falha ao abrir: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  // Abre arquivo informando a pasta explicitamente (sem mexer no listFolder)
  const abrirArquivoDaPasta = async (folder: string, fileName: string) => {
    try {
      const match = fileName.match(/^(.+)\.(txt|json)$/)
      const title = match ? match[1] : fileName
      const ext = match ? match[2] : "txt"
      const res = await fetch(`/api/musicas/item?folder=${encodeURIComponent(folder || "default")}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`)
      const data = await res.json()
      if (res.ok && data?.content) {
        const texto = String(data.content)
        const resultado = extrairCifrasPorSecao(texto)
        setOutput(resultado)
        setOriginalOutput(resultado)
        setSongTitle(title)
        const folderCtx = (folder || "default")
        setCurrentSongFolder(folderCtx)
        // Atualiza índice atual conforme a lista de arquivos da pasta
        const files = await getFilesForFolder(folderCtx)
        const idx = files.findIndex((f) => f === fileName)
        setCurrentSongIndex(idx >= 0 ? idx : 0)
        // Não reaplica transposição automaticamente ao abrir
        setTransposeValue(0)
        setTimeout(() => {
          organizedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
          organizedRef.current?.focus()
        }, 0)
      } else {
        alert(`Falha ao abrir: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  const baixarArquivo = async (fileName: string) => {
    try {
      const match = fileName.match(/^(.+)\.(txt|json)$/)
      const title = match ? match[1] : fileName
      const ext = match ? match[2] : "txt"
      const res = await fetch(`/api/musicas/item?folder=${encodeURIComponent(listFolder || "default")}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`)
      const data = await res.json()
      if (res.ok && data?.content) {
        const blob = new Blob([String(data.content)], { type: ext === "json" ? "application/json" : "text/plain" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = fileName
        a.click()
        URL.revokeObjectURL(url)
      } else {
        alert(`Falha ao baixar: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  const excluirArquivo = async (fileName: string) => {
    try {
      const match = fileName.match(/^(.+)\.(txt|json)$/)
      const title = match ? match[1] : fileName
      const ext = match ? match[2] : "txt"
      const res = await fetch(`/api/musicas/item?folder=${encodeURIComponent(listFolder || "default")}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`, { method: "DELETE" })
      const data = await res.json()
      if (res.ok) {
        setSavedFiles((prev) => prev.filter((f) => f !== fileName))
      } else {
        alert(`Falha ao excluir: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  // Exclui arquivo informando a pasta explicitamente e atualiza lista inline
  const excluirArquivoDaPasta = async (folder: string, fileName: string) => {
    try {
      const match = fileName.match(/^(.+)\.(txt|json)$/)
      const title = match ? match[1] : fileName
      const ext = match ? match[2] : "txt"
      const res = await fetch(`/api/musicas/item?folder=${encodeURIComponent(folder || "default")}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`, { method: "DELETE" })
      const data = await res.json()
      if (res.ok) {
        setFolderFiles((prev) => ({
          ...prev,
          [folder]: (prev[folder] || []).filter((f) => f !== fileName),
        }))
      } else {
        alert(`Falha ao excluir: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  // Baixa arquivo informando pasta explicitamente
  const baixarArquivoDaPasta = async (folder: string, fileName: string) => {
    try {
      const match = fileName.match(/^(.+)\.(txt|json)$/)
      const title = match ? match[1] : fileName
      const ext = match ? match[2] : "txt"
      const res = await fetch(`/api/musicas/item?folder=${encodeURIComponent(folder || "default")}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`)
      const data = await res.json()
      if (res.ok && data?.content) {
        const blob = new Blob([String(data.content)], { type: ext === "json" ? "application/json" : "text/plain" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = fileName
        a.click()
        URL.revokeObjectURL(url)
      } else {
        alert(`Falha ao baixar: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  const excluirPasta = async (folderName: string) => {
    try {
      const res = await fetch(`/api/musicas/pastas?folder=${encodeURIComponent(folderName)}`, { method: "DELETE" })
      const data = await res.json()
      if (res.ok && data?.ok) {
        await listarPastas()
        // Ajusta seleção se a pasta deletada estava ativa
        if (listFolder === folderName) {
          const next = (folders.find((f) => f !== folderName) ?? "default")
          setListFolder(next)
          await listarArquivos()
        }
        if (saveFolder === folderName) {
          setSaveFolder("default")
        }
      } else {
        alert(`Falha ao excluir pasta: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  const listarPastas = async () => {
    try {
      const res = await fetch(`/api/musicas?folder=.`)
      const data = await res.json()
      if (res.ok) {
        setFolders(data.subfolders || data.folders || [])
      }
    } catch (e) {
      // ignore UI noise
    }
  }

  const criarPasta = async () => {
    const nome = (newFolder || "").trim()
    if (!nome) return
    try {
      const res = await fetch(`/api/musicas/pastas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: nome }),
      })
      const data = await res.json()
      if (res.ok) {
        setNewFolder("")
        await listarPastas()
        setListFolder(nome)
        await listarArquivos()
      } else {
        alert(`Falha ao criar pasta: ${data?.error || res.statusText}`)
      }
    } catch (e) {
      alert(`Erro: ${String(e)}`)
    }
  }

  useEffect(() => {
    listarPastas()
  }, [])

  useEffect(() => {
    listarArquivos()
  }, [listFolder])

  // Fecha o popover de nova pasta ao clicar fora
  useEffect(() => {
    if (!showNewFolder) return
    const handleClickOutside = (e: MouseEvent) => {
      const el = newFolderRef.current
      if (el && !el.contains(e.target as Node)) {
        setShowNewFolder(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [showNewFolder])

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

        <div className="flex gap-4">
            <div className="w-64 shrink-0">
              <Card>
                <CardHeader className="pb-2 relative">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Pastas</CardTitle>
                    <div className="flex gap-2">
                      <Button size="sm" variant="default" onClick={() => setShowNewFolder((v) => !v)}>➕</Button>
                    </div>
                  </div>
                  {showNewFolder && (
                    <div ref={newFolderRef} className="absolute top-full right-0 z-50 mt-2 w-64 rounded-md border bg-background shadow p-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Nova pasta"
                          value={newFolder}
                          onChange={(e) => setNewFolder(e.target.value)}
                          className="h-8 px-2 rounded-md border border-input bg-background text-sm flex-1"
                        />
                        <Button
                          size="sm"
                          variant="default"
                          onClick={async () => {
                            await criarPasta()
                            setShowNewFolder(false)
                          }}
                        >
                          Criar
                        </Button>
                      </div>
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">Total: {folders.length}</span>
                  </div>
                  <ul className="space-y-1">
                    {folders.map((folder) => (
                      <li key={folder} className="space-y-1">
                        <div className="flex items-center gap-1">
                          <button
                            className={`flex-1 text-left text-sm px-2 py-1 rounded ${expandedFolders[folder] ? "bg-muted" : "hover:bg-muted"}`}
                            onClick={async () => {
                              setExpandedFolders((prev) => ({ ...prev, [folder]: !prev[folder] }))
                              if (!expandedFolders[folder]) {
                                await listarArquivosDaPasta(folder)
                              }
                            }}
                          >
                            {expandedFolders[folder] ? "📂" : "📁"} {folder}
                          </button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={async () => {
                              const ok = confirm(`Excluir a pasta \"${folder}\" e todas as músicas dentro?`)
                              if (!ok) return
                              await excluirPasta(folder)
                            }}
                          >
                            🗑️
                          </Button>
                        </div>

                        {expandedFolders[folder] && (
                          <div className="ml-4 rounded-md border bg-background p-2">
                            {(folderFiles[folder] || []).length > 0 ? (
                              <ul className="space-y-1">
                                {(folderFiles[folder] || []).map((f) => {
                                  const titleOnly = f.replace(/\.(txt|json)$/i, "")
                                  const isActive = selectedTitle === titleOnly
                                  return (
                                    <li key={f} className="flex items-center gap-1">
                                      <button
                                        className={`flex-1 text-left text-sm px-2 py-1 rounded ${isActive ? "bg-muted font-medium" : "hover:bg-muted"}`}
                                        onClick={async () => {
                                          setSelectedTitle(titleOnly)
                                          await abrirArquivoDaPasta(folder, f)
                                        }}
                                      >
                                        🎵 {titleOnly}
                                      </button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-muted-foreground hover:text-destructive"
                                        onClick={async () => {
                                          const ok = confirm(`Excluir a música \"${titleOnly}\" da pasta \"${folder}\"?`)
                                          if (!ok) return
                                          await excluirArquivoDaPasta(folder, f)
                                        }}
                                      >
                                        🗑️
                                      </Button>
                                    </li>
                                  )
                                })}
                              </ul>
                            ) : (
                              <p className="text-sm text-muted-foreground">Nenhum arquivo listado.</p>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                    {folders.length === 0 && (
                      <li className="text-sm text-muted-foreground">Nenhuma pasta encontrada</li>
                    )}
                  </ul>
                </CardContent>
              </Card>
            </div>
            <div className="flex-1 space-y-6">
            <Card>
              <CardContent className="pt-6">
                <div className="relative flex flex-wrap gap-3">
                  <input
                    type="text"
                    placeholder="Título"
                    value={songTitle}
                    onChange={(e) => setSongTitle(e.target.value)}
                    className="h-9 px-3 rounded-md border border-input bg-background text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Pasta"
                    value={saveFolder}
                    onChange={(e) => setSaveFolder(e.target.value)}
                    className="h-9 px-3 rounded-md border border-input bg-background text-sm"
                  />
                  <Button onClick={() => transpor(transposeValue + 1)} variant="outline">
                    🔼 Transpor +1
                  </Button>
                  <Button onClick={() => transpor(transposeValue - 1)} variant="outline">
                    🔽 Transpor -1
                  </Button>
                  <Button
                    onClick={() => {
                      listarPastas()
                      setShowSaveFolderPicker((v) => !v)
                    }}
                    variant="default"
                  >
                    📁 Salvar em pasta
                  </Button>
                   <Button onClick={salvarNoServidor} variant="default">
                     💾 Salvar
                   </Button>
                   <Button onClick={restaurar} variant="outline">
                     🔄 Restaurar
                   </Button>

                  {showSaveFolderPicker && (
                    <div className="absolute top-full left-0 z-50 mt-2 w-64 rounded-md border bg-background shadow p-2">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Selecionar pasta</span>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={listarPastas}>🔄</Button>
                          <Button size="sm" variant="ghost" onClick={() => setShowSaveFolderPicker(false)}>✖</Button>
                        </div>
                      </div>
                      <ul className="max-h-48 overflow-auto space-y-1">
                        {folders.map((folder) => (
                          <li key={folder}>
                            <button
                              className="w-full text-left text-sm px-2 py-1 rounded hover:bg-muted"
                              onClick={async () => {
                                setSaveFolder(folder)
                                setShowSaveFolderPicker(false)
                              }}
                            >
                              📁 {folder}
                            </button>
                          </li>
                        ))}
                        {folders.length === 0 && (
                          <li className="text-sm text-muted-foreground">Nenhuma pasta encontrada</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {!organizedFullscreen && (
            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle className="text-xl">Cifras Organizadas</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setOrganizedFullscreen(true)}>⛶ Tela cheia</Button>
                </div>
              </CardHeader>
              <CardContent>
                <textarea
                  ref={organizedRef}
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
            )}

            {organizedFullscreen && (
              <div className="fixed inset-0 z-50 bg-background">
                <div className="flex flex-col h-full">
                  <div className="flex items-center justify-between p-4 border-b">
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-semibold">{songTitle || "Sem título"}</span>
                      <span className="text-sm text-muted-foreground">Cifras Organizadas</span>
                    </div>
                    <div className="relative flex items-center gap-2">
                      <Button onClick={() => transpor(transposeValue + 1)} variant="outline">🔼 Transpor +1</Button>
                      <Button onClick={() => transpor(transposeValue - 1)} variant="outline">🔽 Transpor -1</Button>
                      <Button
                        onClick={() => {
                          listarPastas()
                          setShowListFolderPicker((v) => !v)
                        }}
                        variant="outline"
                      >
                        📂 Pastas
                      </Button>
                      <Button onClick={() => navegarNaPasta("prev")} variant="outline">⏮️ Anterior</Button>
                      <Button onClick={() => navegarNaPasta("next")} variant="outline">⏭️ Próximo</Button>
                      <Button onClick={restaurar} variant="outline">🔄 Restaurar</Button>
                      <Button onClick={() => setOrganizedFullscreen(false)} variant="default">✖ Sair</Button>

                      {showListFolderPicker && (
                        <div className="absolute top-full right-0 z-50 mt-2 w-64 rounded-md border bg-background shadow p-2">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">Selecionar pasta (listar)</span>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={listarPastas}>🔄</Button>
                              <Button size="sm" variant="ghost" onClick={() => setShowListFolderPicker(false)}>✖</Button>
                            </div>
                          </div>
                          <ul className="max-h-48 overflow-auto space-y-1">
                            {folders.map((folder) => (
                              <li key={folder}>
                                <button
                                  className="w-full text-left text-sm px-2 py-1 rounded hover:bg-muted"
                                  onClick={async () => {
                                    setListFolder(folder)
                                    setShowListFolderPicker(false)
                                    await listarArquivos()
                                    await abrirPrimeiraDaPasta(folder)
                                  }}
                                >
                                  📂 {folder}
                                </button>
                              </li>
                            ))}
                            {folders.length === 0 && (
                              <li className="text-sm text-muted-foreground">Nenhuma pasta encontrada</li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 min-h-0 p-4">
                    <textarea
                      ref={organizedRef}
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
                      className="h-full w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono resize-none"
                      style={{
                        WebkitAppearance: "none",
                        fontSize: "16px",
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>

      </div>
    </div>
  )
}
