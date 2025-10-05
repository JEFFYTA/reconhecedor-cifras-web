import { NextResponse } from "next/server"
import { promises as fs } from "fs"
import path from "path"
import { supabase } from "@/lib/supabase"

function sanitize(input: string | null | undefined): string {
  const base = (input ?? "").toString().trim().toLowerCase()
  const cleaned = base.replace(/[^a-z0-9\-_.\s]/gi, "")
  return cleaned.replace(/\s+/g, "-") || "default"
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const {
      folder = "default",
      filename,
      content,
      ext = "txt",
    } = body || {}

    if (!filename || !content) {
      return NextResponse.json(
        { error: "'filename' e 'content' são obrigatórios" },
        { status: 400 }
      )
    }

    const safeFolder = sanitize(folder)
    const safeName = sanitize(filename)
    const extension = ext === "json" ? "json" : "txt"

    if (supabase) {
      const safeUser = "global"
      const { data, error } = await supabase
        .from("songs")
        .insert({ user_id: safeUser, folder: safeFolder, title: safeName, ext: extension, content: String(content) })
        .select()

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      return NextResponse.json({ ok: true, id: data?.[0]?.id, path: `supabase:songs/${safeFolder}/${safeName}` })
    } else {
      const baseDir = path.join(process.cwd(), "data", "musicas", safeFolder)
      await fs.mkdir(baseDir, { recursive: true })

      const filePath = path.join(baseDir, `${safeName}.${extension}`)
      const payload = extension === "json" ? JSON.stringify(content, null, 2) : String(content)
      await fs.writeFile(filePath, payload, "utf8")

      return NextResponse.json({ ok: true, path: path.relative(process.cwd(), filePath) })
    }
  } catch (err) {
    return NextResponse.json(
      { error: "Falha ao salvar música", details: String(err) },
      { status: 500 }
    )
  }
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url)
    const folder = sanitize(url.searchParams.get("folder") ?? "default")
    if (supabase) {
      if (folder === ".") {
        const { data, error } = await supabase
          .from("songs")
          .select("folder")

        if (error) {
          return NextResponse.json({ error: error.message, files: [], subfolders: [] }, { status: 500 })
        }
        const uniqueFolders = Array.from(new Set((data || []).map((r: any) => r.folder))).filter(Boolean)
        return NextResponse.json({ dir: `supabase:songs`, files: [], subfolders: uniqueFolders })
      } else {
        const { data, error } = await supabase
          .from("songs")
          .select("id,title,folder,ext,created_at")
          .eq("folder", folder)
          .neq("title", "__folder__")
          .order("created_at", { ascending: false })

        if (error) {
          return NextResponse.json({ error: error.message, files: [], subfolders: [] }, { status: 500 })
        }
        const files = (data || []).map((r: any) => `${r.title}.${r.ext}`)
        return NextResponse.json({ dir: `supabase:songs/${folder}`, files, subfolders: [] })
      }
    } else {
      const baseDir = path.join(process.cwd(), "data", "musicas", folder)

      const entries = await fs.readdir(baseDir, { withFileTypes: true })
      const files = entries.filter((e) => e.isFile()).map((e) => e.name)
      const subfolders = entries.filter((e) => e.isDirectory()).map((e) => e.name)

      return NextResponse.json({ dir: path.relative(process.cwd(), baseDir), files, subfolders })
    }
  } catch (err) {
    return NextResponse.json(
      { error: "Pasta não encontrada", files: [], subfolders: [] },
      { status: 404 }
    )
  }
}