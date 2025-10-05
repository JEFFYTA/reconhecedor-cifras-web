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
    const { folder } = body || {}
    if (!folder) {
      return NextResponse.json({ error: "Parâmetro 'folder' é obrigatório" }, { status: 400 })
    }

    const safeFolder = sanitize(folder)

    if (supabase) {
      const safeUser = "global"
      const { error } = await supabase
        .from("songs")
        .insert({ user_id: safeUser, folder: safeFolder, title: "__folder__", ext: "json", content: "{}" })

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      return NextResponse.json({ ok: true, folder: safeFolder, backend: "supabase" })
    } else {
      const baseDir = path.join(process.cwd(), "data", "musicas", safeFolder)
      await fs.mkdir(baseDir, { recursive: true })
      return NextResponse.json({ ok: true, folder: safeFolder, backend: "fs" })
    }
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url)
    const folderParam = url.searchParams.get("folder") ?? ""
    if (!folderParam) {
      return NextResponse.json({ error: "Parâmetro 'folder' é obrigatório" }, { status: 400 })
    }

    const safeFolder = sanitize(folderParam)

    if (supabase) {
      const { error } = await supabase
        .from("songs")
        .delete()
        .eq("folder", safeFolder)

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      return NextResponse.json({ ok: true, folder: safeFolder, backend: "supabase" })
    } else {
      const baseDir = path.join(process.cwd(), "data", "musicas", safeFolder)
      await fs.rm(baseDir, { recursive: true, force: true })
      return NextResponse.json({ ok: true, folder: safeFolder, backend: "fs" })
    }
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}