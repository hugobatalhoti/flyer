import type { ComponentProps, ReactNode } from 'react'
import type { Control, FieldPath, FieldValues, UseFormReturn } from 'react-hook-form'
import { DatePicker } from '@/components/DatePicker'
import { DateRangePicker } from '@/components/DateRangePicker'
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

type Base<T extends FieldValues> = { control: Control<T>; name: FieldPath<T>; label: string; description?: string }

export function FormInput<T extends FieldValues>({ control, name, label, description, ...props }: Base<T> & Omit<ComponentProps<typeof Input>, 'name'>) {
  return (
    <FormField control={control} name={name} render={({ field }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <FormControl><Input {...props} {...field} value={field.value ?? ''} /></FormControl>
        {description && <FormDescription>{description}</FormDescription>}
        <FormMessage />
      </FormItem>
    )} />
  )
}

export function FormTextarea<T extends FieldValues>({ control, name, label, description }: Base<T>) {
  return (
    <FormField control={control} name={name} render={({ field }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <FormControl><Textarea {...field} value={field.value ?? ''} /></FormControl>
        {description && <FormDescription>{description}</FormDescription>}
        <FormMessage />
      </FormItem>
    )} />
  )
}

export function FormSelect<T extends FieldValues>({ control, name, label, description, options, aoMudar }: Base<T> & { options: { valor: string; rotulo: ReactNode }[]; aoMudar?: (v: string) => void }) {
  return (
    <FormField control={control} name={name} render={({ field }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <Select value={field.value} onValueChange={(v) => (field.onChange(v), aoMudar?.(v))}>
          <FormControl><SelectTrigger className="w-full"><SelectValue /></SelectTrigger></FormControl>
          <SelectContent>{options.map((o) => <SelectItem key={o.valor} value={o.valor}>{o.rotulo}</SelectItem>)}</SelectContent>
        </Select>
        {description && <FormDescription>{description}</FormDescription>}
        <FormMessage />
      </FormItem>
    )} />
  )
}

export function FormDate<T extends FieldValues>({ control, name, label, description, desde }: Base<T> & { desde?: string }) {
  return (
    <FormField control={control} name={name} render={({ field }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <FormControl><DatePicker valor={field.value ?? ''} aoMudar={field.onChange} desde={desde} /></FormControl>
        {description && <FormDescription>{description}</FormDescription>}
        <FormMessage />
      </FormItem>
    )} />
  )
}

/** Período da viagem em um único seletor (grava ida e volta nos campos start_date e end_date). */
export function FormPeriodo({ form, label = 'Período' }: { form: UseFormReturn<any>; label?: string }) { // eslint-disable-line
  const [inicio, fim] = form.watch(['start_date', 'end_date']) as [string, string]
  const erro = form.formState.errors.start_date?.message ?? form.formState.errors.end_date?.message
  return (
    <FormField control={form.control} name="start_date" render={() => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <FormControl>
          <DateRangePicker valor={{ inicio: inicio ?? '', fim: fim ?? '' }} aoMudar={(p) => { form.setValue('start_date', p.inicio, { shouldValidate: true }); form.setValue('end_date', p.fim, { shouldValidate: true }) }} />
        </FormControl>
        {erro && <p data-slot="form-message" className="text-sm text-destructive">{String(erro)}</p>}
      </FormItem>
    )} />
  )
}
