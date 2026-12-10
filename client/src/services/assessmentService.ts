import { api } from './api'
import type { Assessment, NewAssessment } from '../types'

export async function fetchAssessments(): Promise<Assessment[]> {
  const response = await api.get<Assessment[]>('/assessments')
  return response.data
}

export async function createAssessment(item: NewAssessment): Promise<Assessment> {
  const response = await api.post<Assessment>('/assessments', item)
  return response.data
}

export async function clearAssessments(): Promise<void> {
  await api.delete('/assessments')
}
