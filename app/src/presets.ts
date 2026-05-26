export interface ServicePreset {
  name: string
  intervalKm?: number
  intervalDays?: number
  category: 'silnik' | 'hamulce' | 'filtry' | 'plyny' | 'rozrzad' | 'opony' | 'urzedowe' | 'inne'
}

export const SERVICE_PRESETS: ServicePreset[] = [
  // Silnik / olej
  { name: 'Wymiana oleju silnikowego', intervalKm: 15000, intervalDays: 365, category: 'silnik' },
  { name: 'Filtr oleju', intervalKm: 15000, intervalDays: 365, category: 'filtry' },
  { name: 'Świece zapłonowe', intervalKm: 30000, intervalDays: 1095, category: 'silnik' },

  // Filtry
  { name: 'Filtr powietrza', intervalKm: 30000, intervalDays: 730, category: 'filtry' },
  { name: 'Filtr kabinowy', intervalKm: 15000, intervalDays: 365, category: 'filtry' },
  { name: 'Filtr paliwa', intervalKm: 60000, intervalDays: 1460, category: 'filtry' },

  // Hamulce
  { name: 'Klocki hamulcowe — przód', intervalKm: 40000, category: 'hamulce' },
  { name: 'Klocki hamulcowe — tył', intervalKm: 60000, category: 'hamulce' },
  { name: 'Tarcze hamulcowe — przód', intervalKm: 80000, category: 'hamulce' },
  { name: 'Tarcze hamulcowe — tył', intervalKm: 120000, category: 'hamulce' },
  { name: 'Płyn hamulcowy', intervalDays: 730, category: 'plyny' },

  // Płyny
  { name: 'Płyn chłodniczy', intervalKm: 60000, intervalDays: 1460, category: 'plyny' },
  { name: 'Olej w skrzyni biegów', intervalKm: 60000, category: 'plyny' },

  // Rozrząd
  { name: 'Pasek rozrządu', intervalKm: 90000, intervalDays: 1825, category: 'rozrzad' },
  { name: 'Łańcuch rozrządu (kontrola)', intervalKm: 100000, category: 'rozrzad' },

  // Opony
  { name: 'Wymiana opon: lato → zima', intervalDays: 365, category: 'opony' },
  { name: 'Wymiana opon: zima → lato', intervalDays: 365, category: 'opony' },
  { name: 'Wyważenie i geometria', intervalKm: 30000, category: 'opony' },

  // Urzędowe
  { name: 'Przegląd techniczny', intervalDays: 365, category: 'urzedowe' },
  { name: 'Ubezpieczenie OC', intervalDays: 365, category: 'urzedowe' },
  { name: 'Ubezpieczenie AC', intervalDays: 365, category: 'urzedowe' },
]

export const CATEGORY_LABELS: Record<ServicePreset['category'], string> = {
  silnik: 'Silnik',
  hamulce: 'Hamulce',
  filtry: 'Filtry',
  plyny: 'Płyny',
  rozrzad: 'Rozrząd',
  opony: 'Opony i koła',
  urzedowe: 'Urzędowe / ubezpieczenia',
  inne: 'Inne',
}
