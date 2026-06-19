import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'

export const maxDuration = 30

// Parse CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
function getCloudinaryConfig() {
  const url = process.env.CLOUDINARY_URL
  if (url) {
    const match = url.match(/cloudinary:\/\/(\d+):([^@]+)@(.+)/)
    if (match) {
      return { apiKey: match[1], apiSecret: match[2], cloudName: match[3] }
    }
  }
  return {
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['creator', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Only creators can upload images' }, { status: 403 })
    }

    const { apiKey, apiSecret, cloudName } = getCloudinaryConfig()

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json({
        error: 'Cloudinary not configured. Add CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET to environment variables.',
      }, { status: 500 })
    }

    const formData = await req.formData()
    const file = formData.get('image') as File | null
    if (!file) return NextResponse.json({ error: 'No image uploaded' }, { status: 400 })

    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']
    if (!allowed.includes(file.type)) {
      return NextResponse.json({ error: 'Only PNG/JPG/WEBP images allowed' }, { status: 400 })
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image must be under 10MB' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const base64 = buffer.toString('base64')
    const dataUri = `data:${file.type};base64,${base64}`

    // Sign the upload request
    const timestamp = Math.round(Date.now() / 1000)
    const folder = 'worksheets'
    const crypto = await import('crypto')
    const signStr = `folder=${folder}&timestamp=${timestamp}${apiSecret}`
    const signature = crypto.createHash('sha256').update(signStr).digest('hex')

    const uploadForm = new FormData()
    uploadForm.append('file', dataUri)
    uploadForm.append('api_key', apiKey)
    uploadForm.append('timestamp', String(timestamp))
    uploadForm.append('signature', signature)
    uploadForm.append('folder', folder)

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: 'POST', body: uploadForm }
    )

    const uploadData = await uploadRes.json()

    if (!uploadRes.ok) {
      console.error('Cloudinary upload error:', JSON.stringify(uploadData))
      return NextResponse.json({
        error: `Cloudinary: ${uploadData?.error?.message || JSON.stringify(uploadData)}`,
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      url: uploadData.secure_url,
      width: uploadData.width,
      height: uploadData.height,
      aspectRatio: uploadData.width / uploadData.height,
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('Upload route error:', msg)
    return NextResponse.json({ error: `Upload failed: ${msg}` }, { status: 500 })
  }
}
