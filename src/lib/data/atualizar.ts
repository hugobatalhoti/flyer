import { toast } from 'sonner'
import { completarCoordenadas } from './geocode'
import { iniciar, sincronizar } from './store'

/** Botão "atualizar": sincroniza a fila offline, baixa os dados de novo e refaz as coordenadas pendentes. */
export async function atualizarTudo() {
  await iniciar()
  await sincronizar()
  void completarCoordenadas(true)
  toast.success('Dados atualizados')
}
