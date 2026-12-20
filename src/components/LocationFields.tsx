import { useEffect, useState } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { Combobox, type OpcaoCombo } from '@/components/Combobox'
import { Flag, listarPaises } from '@/components/Flag'
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'

/** País e lugar. As coordenadas não aparecem na interface: o app as busca sozinho em segundo plano. */
export const localSchema = {
  place: z.string().trim().min(1, 'Informe o lugar.'),
  country_code: z.string().min(2, 'Escolha o país.'),
}

export function LocationFields({ form }: { form: UseFormReturn<FieldValues> }) {
  const [paises, setPaises] = useState<OpcaoCombo[]>([])
  useEffect(() => {
    void listarPaises().then((l) => setPaises(l.map((p) => ({ valor: p.code, rotulo: p.nome, extra: <Flag code={p.code} /> }))))
  }, [])
  return (
    <div className="grid gap-4">
      <FormField control={form.control} name="country_code" render={({ field }) => (
        <FormItem>
          <FormLabel>País</FormLabel>
          <FormControl><Combobox valor={field.value ?? ''} aoMudar={field.onChange} opcoes={paises} placeholder="Escolha o país" busca="Buscar país…" /></FormControl>
          <FormMessage />
        </FormItem>
      )} />
      <FormField control={form.control} name="place" render={({ field }) => (
        <FormItem>
          <FormLabel>Lugar</FormLabel>
          <FormControl><Input placeholder="Ex.: Santiago" {...field} /></FormControl>
          <FormDescription>A posição no mapa é encontrada automaticamente.</FormDescription>
          <FormMessage />
        </FormItem>
      )} />
    </div>
  )
}
