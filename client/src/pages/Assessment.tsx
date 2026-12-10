import { useState } from 'react'
import { LoaderCircle, Sparkles } from 'lucide-react'
import PageHeading from '../components/PageHeading'
import CategoryBadge from '../components/CategoryBadge'
import { getApiError, requestPrediction } from '../services/api'
import type { BmiCategory, NewAssessment, PredictionPayload, PredictionResponse } from '../types'

type Props = { onSave: (item: NewAssessment) => Promise<void>; onApiSuccess: () => void }
const classify = (bmi: number): BmiCategory => bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy' : bmi < 30 ? 'Overweight' : 'Obese'

export default function Assessment({ onSave, onApiSuccess }: Props) {
  const [weight,setWeight] = useState('70'), [height,setHeight] = useState('170')
  const [age,setAge] = useState('25'), [calories,setCalories] = useState('2200')
  const [exercise,setExercise] = useState('3'), [sleep,setSleep] = useState('7'), [stress,setStress] = useState('4')
  const [bmi,setBmi] = useState<number | null>(null), [category,setCategory] = useState<BmiCategory | null>(null)
  const [prediction,setPrediction] = useState<PredictionResponse | null>(null)
  const [error,setError] = useState(''), [loading,setLoading] = useState(false)

  const validate = () => {
    const w=Number(weight), h=Number(height), a=Number(age), c=Number(calories), e=Number(exercise), s=Number(sleep), st=Number(stress)
    if (!Number.isFinite(w) || w<20 || w>350 || !Number.isFinite(h) || h<80 || h>250) throw new Error('Enter weight between 20–350 kg and height between 80–250 cm.')
    return {w,h,a,c,e,s,st}
  }
  const calculate = async () => {
    try {
      const v=validate(), result=Number((v.w/((v.h/100)**2)).toFixed(2)), group=classify(result)
      setBmi(result); setCategory(group); setPrediction(null); setError('')
      await onSave({bmi:result,category:group,source:'calculated'})
    } catch(e) { setError(getApiError(e)) }
  }
  const predict = async () => {
    try {
      const v=validate()
      if (v.a<16 || v.a>100 || v.c<500 || v.c>7000 || v.e<0 || v.e>40 || v.s<1 || v.s>18 || v.st<1 || v.st>10) throw new Error('Check lifestyle values: age 16–100, calories 500–7000, exercise 0–40, sleep 1–18, stress 1–10.')
      setLoading(true); setError('')
      // Existing FastAPI contract: height must be metres, although the form accepts centimetres.
      const payload: PredictionPayload = {weight:v.w,height:v.h/100,age:v.a,calories:v.c,exercise:v.e,sleep:v.s,stress:v.st}
      const result=await requestPrediction(payload)
      setPrediction(result); setBmi(result.bmi); setCategory(result.current_category); onApiSuccess()
      await onSave({bmi:result.bmi,category:result.current_category,predicted:result.future_bmi,predictedCategory:result.risk_category,source:'ml'})
    } catch(e) { setError(getApiError(e)) } finally { setLoading(false) }
  }
  return <>
    <PageHeading eyebrow="PERSONAL ASSESSMENT" title="BMI calculator & AI estimate" description="Calculate your current BMI or request the experimental Random Forest estimate. Every result is saved to your account."/>
    <div className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
      <section className="surface-card">
        <div className="mb-6"><p className="font-display text-lg font-bold text-slate-900">Your measurements</p><p className="mt-1 text-sm text-slate-500">Enter your current measurements and lifestyle information.</p></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField label="Weight" unit="kg" value={weight} set={setWeight}/>
          <NumberField label="Height" unit="cm" value={height} set={setHeight}/>
        </div>
        <div className="my-7 border-t border-slate-100"/>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold text-slate-800">Lifestyle information</p><p className="mt-1 text-xs text-slate-500">Required for the experimental ML prediction, not basic BMI.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold tracking-wider text-slate-500">OPTIONAL FOR BMI</span></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField label="Age" unit="years" value={age} set={setAge}/>
          <NumberField label="Daily calories" unit="kcal" value={calories} set={setCalories}/>
          <NumberField label="Weekly exercise" unit="hours" value={exercise} set={setExercise}/>
          <NumberField label="Daily sleep" unit="hours" value={sleep} set={setSleep}/>
          <NumberField label="Stress level" unit="1–10" value={stress} set={setStress}/>
        </div>
        {error && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <div className="mt-7 flex flex-wrap gap-3"><button onClick={calculate} className="btn-secondary">Calculate BMI</button><button onClick={predict} disabled={loading} className="btn-primary">{loading ? <><LoaderCircle className="animate-spin" size={17}/> Predicting…</> : <><Sparkles size={17}/> Predict with ML</>}</button></div>
        <p className="mt-5 text-xs leading-5 text-slate-400">The bundled model was trained on synthetic demonstration data. Its output is experimental and is not a clinically validated forecast or medical recommendation.</p>
      </section>
      <div className="space-y-5">
        <section className="result-panel"><p className="text-xs font-bold tracking-[.18em] text-emerald-200">YOUR CURRENT BMI</p><p className="mt-4 font-display text-5xl font-extrabold">{bmi === null ? '—' : bmi.toFixed(1)}<span className="ml-2 text-sm font-medium text-emerald-200">kg/m²</span></p><div className="mt-4">{category ? <CategoryBadge category={category}/> : <span className="text-sm text-emerald-100">Complete your measurements to see a result.</span>}</div><div className="mt-7 h-2 rounded-full bg-emerald-800"><div className="h-2 rounded-full bg-emerald-300 transition-all" style={{width:bmi === null ? '0%' : `${Math.min(100,Math.max(4,((bmi-12)/28)*100))}%`}}/></div><div className="mt-2 flex justify-between text-[10px] text-emerald-200"><span>Low</span><span>Healthy</span><span>High</span></div></section>
        <section className="surface-card"><p className="text-xs font-bold tracking-[.18em] text-emerald-700">MACHINE-LEARNING OUTPUT</p><h3 className="mt-2 font-display text-lg font-bold text-slate-900">Estimated future BMI</h3>{prediction ? <><p className="mt-4 text-4xl font-extrabold text-slate-900">{prediction.future_bmi.toFixed(1)} <span className="text-sm font-medium text-slate-400">kg/m²</span></p><div className="mt-3"><CategoryBadge category={prediction.risk_category}/></div><p className="mt-4 text-xs leading-5 text-slate-500">{prediction.prediction_horizon}</p><div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{prediction.disclaimer}</div></> : <div className="py-8 text-center text-sm text-slate-400"><Sparkles className="mx-auto mb-3 text-emerald-500" size={27}/>Your model estimate appears here after selecting Predict with ML.</div>}</section>
      </div>
    </div>
  </>
}

function NumberField({label,unit,value,set}:{label:string;unit:string;value:string;set:(v:string)=>void}) {
  return <label className="block"><span className="text-sm font-semibold text-slate-700">{label}</span><div className="mt-2 flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100"><input className="w-full bg-transparent py-3 text-sm text-slate-900 outline-none" type="number" value={value} onChange={e=>set(e.target.value)} min="0"/><span className="text-xs text-slate-400">{unit}</span></div></label>
}