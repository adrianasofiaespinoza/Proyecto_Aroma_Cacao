import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import * as api from '../../api/endpoints'
import { Button, Field, Notice, TextInput } from '../../components/ui'
import { describeError } from '../../lib/errors'
import { AuthFrame, AuthHeading } from '../AuthFrame'

/**
 * /recuperar: «¿Olvidaste la contraseña?» (pedido del profesor, 2026-12-01). La persona escribe
 * su correo y le llega una contraseña nueva, que reemplaza a la anterior. Al entrar con ella,
 * el sistema la obliga a elegir una propia.
 */
export function RecoverPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ title: string; message: string; code?: string } | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const emailError = !/^\S+@\S+\.\S+$/.test(email.trim()) ? 'Escribe tu correo.' : undefined

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    setError(null)
    if (emailError) return
    setBusy(true)
    try {
      await api.forgotPassword(email.trim())
      setSentTo(email.trim())
    } catch (err) {
      setError(describeError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthFrame onSubmit={submit}>
      {sentTo ? (
        <>
          <AuthHeading eyebrow="Recuperar contraseña" title="Revisa tu correo" />
          <Notice tone="ok" title="Pedido recibido">
            Si <b>{sentTo}</b> está registrado, en unos minutos te llegará una contraseña nueva. Revisa también la carpeta de spam.
          </Notice>
          <p className="login-text">
            Tu contraseña anterior ya no sirve. Entra con la del correo y el sistema te pedirá que elijas una propia.
          </p>
          <Button variant="primary" size="xl" block icon="box-arrow-in-right" onClick={() => navigate('/login')}>Ir a iniciar sesión</Button>
          <p className="login-text">¿No te llegó? Puedes pedir otra en 2 minutos, o pedirle al coordinador que resetee tu contraseña.</p>
        </>
      ) : (
        <>
          <AuthHeading eyebrow="¿Olvidaste la contraseña?" title="Recuperar contraseña">
            Escribe tu correo y te enviaremos una contraseña nueva.
          </AuthHeading>
          {error && <Notice tone="danger" title={error.title} code={error.code}>{error.message}</Notice>}
          <Field
            label="Correo"
            htmlFor="rc-email"
            required
            info="El correo con el que entras al sistema. La contraseña nueva reemplaza a la anterior y, al entrar con ella, tendrás que elegir una propia."
            error={touched ? emailError : undefined}
          >
            <TextInput id="rc-email" icon="envelope" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          </Field>
          <Button variant="primary" size="xl" block icon="envelope" type="submit" loading={busy}>Enviar contraseña nueva</Button>
          <Button variant="ghost" icon="chevron-left" onClick={() => navigate('/login')}>Volver a iniciar sesión</Button>
        </>
      )}
    </AuthFrame>
  )
}
