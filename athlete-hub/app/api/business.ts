import type {
  AthleteAnalyticsDto,
  AthleteCreateRequest,
  AthleteLoadBaseline,
  AthleteMeasurementsCreateRequest,
  AthleteMeasurementsResponse,
  AthleteMeasurementsUpdateRequest,
  AthleteResponse,
  AthleteUpdateRequest,
  CalendarEventCreateRequest,
  CalendarEventResponse,
  CalendarEventUpdateRequest,
  CalendarSessionResponse,
  CoachDashboardSummaryDto,
  InjuryCreateDTO,
  InjuryResponseDTO,
  InjuryUpdateDTO,
  Pagination,
  Result,
  RpeEmailStatus,
  RpeEventEntries,
  RpeHistoricalEntryDto,
  RpeLastSessionOverviewDto,
  RpeLinkQueueResponseDto,
  RpeLinkQueueSubmitRpeDto,
  SleepQuestionnaireSubmitDto,
  SleepResponseDto,
  StaffPendingEvent,
  StaffRpeEntry,
  TestDefinitionDto,
  TestEntryGridDto,
  TestManagementCreateRequest,
  TestManagementUpdateRequest,
  TestResultSaveDto
} from '../types/api'
import type { TestComparisonDto } from '../types/api'
import axios from 'axios'
import config from '@/config'
import api from './client-optimized'

export const athleteApi = {
  // Atleti
  getReadiness: () => api.get<Result<any>>('/Readiness'),
  getWorkloads: () => api.get<Result<any>>('/Workload/workloads'),
  getAll: () => api.get<Result<AthleteResponse[]>>('/Athletes'),
  getById: (id: number) => api.get<Result<AthleteResponse>>(`/Athletes/${id}`),
  create: (data: AthleteCreateRequest) => api.post<Result<AthleteResponse>>('/Athletes', data),
  update: (id: number, data: AthleteUpdateRequest) => api.put<Result<boolean>>(`/Athletes/${id}`, data),
  delete: (id: number) => api.delete<Result<boolean>>(`/Athletes/${id}`),

  // Storico di carico dichiarato (ACWR stimato senza attendere 21 giorni di RPE)
  getLoadBaseline: (id: number) => api.get<Result<AthleteLoadBaseline | null>>(`/Athletes/${id}/load-baseline`),
  setLoadBaseline: (id: number, data: AthleteLoadBaseline) => api.put<Result<AthleteLoadBaseline>>(`/Athletes/${id}/load-baseline`, data),
  clearLoadBaseline: (id: number) => api.delete<Result<boolean>>(`/Athletes/${id}/load-baseline`),

  // Misurazioni Atleti
  getAllMeasurements: () => api.get<Result<AthleteMeasurementsResponse[]>>('/AthleteMeasurements'),
  getMeasurementById: (id: number) => api.get<Result<AthleteMeasurementsResponse>>(`/AthleteMeasurements/${id}`),
  getMeasurementsByAthlete: (athleteId: number) => api.get<Result<AthleteMeasurementsResponse[]>>(`/AthleteMeasurements/athlete/${athleteId}`),
  createMeasurement: (data: AthleteMeasurementsCreateRequest) => api.post<Result<AthleteMeasurementsResponse>>('/AthleteMeasurements', data),
  updateMeasurement: (id: number, data: AthleteMeasurementsUpdateRequest) => api.put<Result<boolean>>(`/AthleteMeasurements/${id}`, data),
  deleteMeasurement: (id: number) => api.delete<Result<boolean>>(`/AthleteMeasurements/${id}`),

  // --- Calendario / Agenda ---
  getAllEvents: (month?: number, year?: number) => {
    const params = month || year ? { params: { month, year } } : {}
    return api.get<Result<CalendarEventResponse[]>>('/Calendar', params)
  },
  getUpcomingSessions: () =>
    api.get<Result<CalendarSessionResponse[]>>('/Calendar/sessions'),

  getEventsByAthlete: (athleteId: number) =>
    api.get<Result<CalendarEventResponse[]>>(`/Calendar/athlete/${athleteId}`),

  createEvent: (data: CalendarEventCreateRequest) =>
    api.post<Result<CalendarEventResponse>>('/Calendar', data),

  updateEvent: (id: number, data: CalendarEventUpdateRequest) =>
    api.put<Result<boolean>>(`/Calendar/${id}`, data),

  // confirmRpeLoss: elimina anche se l'evento ha RPE compilati
  deleteEvent: (id: number, confirmRpeLoss = false) =>
    api.delete<Result<boolean>>(`/Calendar/${id}`, { params: confirmRpeLoss ? { confirmRpeLoss: true } : undefined }),

  // 1. Recupera i protocolli di test disponibili (es. Salto CMJ, Sprint 30m)
  getTestDefinitions: () =>
    api.get<Result<any[]>>('/Calendar/test-definitions'), // Assicurati di avere questo controller o endpoint

  // 2. Recupera la griglia di inserimento per un evento specifico
  getTestGrid: (eventId: number) =>
    api.get<Result<TestEntryGridDto>>(`/Calendar/${eventId}/test-grid`),

  // 3. Salva i risultati del test in modo massivo
  saveTestResults: (eventId: number, results: TestResultSaveDto[]) =>
    api.post<Result<boolean>>(`/Calendar/${eventId}/results`, results),

  // RPE inserito dallo staff (atleti con modalità 'Staff', es. minorenni)
  getEventRpeEntries: (eventId: number) =>
    api.get<Result<RpeEventEntries>>(`/RpeLinkQueue/event/${eventId}/entries`),

  saveStaffRpeEntries: (eventId: number, entries: StaffRpeEntry[]) =>
    api.put<Result<number>>(`/RpeLinkQueue/event/${eventId}/staff-entries`, entries),

  getStaffPendingEvents: () =>
    api.get<Result<StaffPendingEvent[]>>('/RpeLinkQueue/staff-pending-events'),

  submitRpe: (data: RpeLinkQueueSubmitRpeDto) =>
    api.post<Result<boolean>>('/RpeLinkQueue/submit-rpe-value', data),

  getAllInfoFromToken: (tokenId: string) =>
    api.post<Result<RpeLinkQueueResponseDto>>(`/RpeLinkQueue/get-all-info-from-token`, { rpeTokenId: tokenId }),

  getLastSessionInfo: () =>
    api.get<Result<RpeLastSessionOverviewDto>>('/RpeLinkQueue/get-last-session-info'),
  // Esempio nel file api
  getHistoricalAnalysis: (
    athleteId: number,
    pageIndex: number,
    pageSize: number,
  ) => {
    const params = { params: { athleteId, pageIndex, pageSize } }
    return api.get<Result<Pagination<RpeHistoricalEntryDto>>>(
      '/RpeLinkQueue/get-historical-session-datas',
      params,
    )
  },
  getDatasForAnalytics: (id: number, from: string, to: string) => {
    const params = { params: { id, from, to } }
    return api.get<Result<AthleteAnalyticsDto>>('/Athletes/get-datas-for-analytics', params)
  },
  /**
   * Recupera lo storico infortuni di un atleta specifico
   * @param athleteId ID dell'atleta
   */
  getInjuries: (athleteId: number) =>
    api.get<Result<InjuryResponseDTO[]>>(`/Injury/athlete/${athleteId}`),

  /**
   * Registra un nuovo infortunio
   * @param data DTO di creazione infortunio (con Enum numerici)
   */
  createInjury: (data: InjuryCreateDTO) =>
    api.post<Result<InjuryResponseDTO>>('/Injury', data),

  /**
   * Aggiorna i dettagli o lo stato di un infortunio esistente
   * @param id ID del record infortunio
   * @param data DTO di aggiornamento
   */
  updateInjury: (id: number, data: InjuryUpdateDTO) =>
    api.put<Result<boolean>>(`/Injury/${id}`, data),

  /**
   * Elimina un record di infortunio
   * @param id ID del record infortunio
   */
  deleteInjury: (id: number) =>
    api.delete<Result<boolean>>(`/Injury/${id}`),

  getSummary: (from?: string, to?: string) => {
    const cfg = (from && to) ? { params: { from, to } } : undefined
    return api.get<Result<CoachDashboardSummaryDto>>('/dashboard/get-data-for-dashboard', cfg)
  },

  // Recupera i lookup veloci (ID e Nome)
  testDefGetAllLookups: () =>
    api.get<Result<any[]>>('/TestDefinitions'),

  // Recupera tutte le definizioni complete di metriche
  testDefGetAllDefinitions: () =>
    api.get<Result<TestDefinitionDto[]>>('/TestDefinitions/all'),

  // Recupera una definizione specifica per ID
  testDefGetById: (id: number) =>
    api.get<Result<TestDefinitionDto>>(`/TestDefinitions/${id}`),

  // Crea una nuova codifica test
  testDefCreate: (data: TestManagementCreateRequest) =>
    api.post<Result<TestDefinitionDto>>('/TestDefinitions', data),

  // Aggiorna una codifica esistente
  testDefUpdate: (id: number, data: TestManagementUpdateRequest) =>
    api.put<Result<TestDefinitionDto>>(`/TestDefinitions/${id}`, data),

  // Elimina una codifica test
  testDefDelete: (id: number) =>
    api.delete<Result<boolean>>(`/TestDefinitions/${id}`),

  // Recupera il confronto risultati per un evento di test (CalendarController [HttpGet("{id}/test-comparison")])
  getTestComparison: (eventId: number) =>
    api.get<Result<TestComparisonDto>>(`/Calendar/${eventId}/test-comparison`),

  // New: Recupera i confronti (tutti i test) per un atleta
  getTestComparisons: (athleteId: number) =>
    api.get<Result<TestComparisonDto[]>>(`/Athletes/${athleteId}/test-comparisons`),

  getInfoForEmailStatus: (pageIndex: number, pageSize: number) =>
    api.get<Result<Pagination<RpeEmailStatus>>>(`/RpeLinkQueue/get-info-status-email`, {
      params: { pageIndex, pageSize },
    }),

  // confirmOverwrite: reinvia anche se l'RPE è già compilato, cancellandolo
  resendRpeEmail: (emailId: number, confirmOverwrite = false) =>
    api.post(`/RpeLinkQueue/resend`, { emailId, confirmOverwrite }),

  // Correzione della durata effettiva di una sessione RPE (staff)
  updateRpeDuration: (rpeId: number, durationMinutes: number) =>
    api.put<Result<boolean>>(`/RpeLinkQueue/${rpeId}/duration`, { durationMinutes }),

  // Destinatario, oggetto e testo sono decisi dal server
  sendSleepTokenEmail: (athleteId: number) =>
    api.post<Result<boolean>>(`/Athletes/${athleteId}/sleep-token-email`),

  // -------------------- SLEEP --------------------
  getSleepData: (athleteId: number, date: string) =>
    api.get<Result<SleepResponseDto>>(`/Sleep/${athleteId}/${date}`),

  getSleepHistory: (athleteId: number, from?: string, to?: string) => {
    const params = { params: { ...(from && { from }), ...(to && { to }) } }
    return api.get<Result<SleepResponseDto[]>>(`/Sleep/${athleteId}/history`, params)
  },

  // Public anonymous endpoint — uses plain axios to avoid Pinia/auth interceptor
  submitQuestionnaire: (data: SleepQuestionnaireSubmitDto) =>
    axios.post<Result<boolean>>(`${config.apiEndpoint}/Sleep/Questionnaire`, data, {
      headers: { 'Content-Type': 'application/json' },
      withCredentials: false,
    }),

}
