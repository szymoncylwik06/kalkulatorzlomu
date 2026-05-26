import Dexie, { type Table } from 'dexie'

export interface Car {
  id?: number
  make: string
  model: string
  year: number
  vin?: string
  currentMileage: number
  mileageUpdatedAt: number
  notes?: string
  createdAt: number
}

export interface MaintenanceItem {
  id?: number
  carId: number
  name: string
  intervalKm?: number
  intervalDays?: number
  lastDoneKm?: number
  lastDoneAt?: number
  notes?: string
  createdAt: number
}

export interface MaintenanceLog {
  id?: number
  itemId: number
  carId: number
  doneAtMileage: number
  doneAtDate: number
  cost?: number
  notes?: string
}

export interface MileageReading {
  id?: number
  carId: number
  mileage: number
  recordedAt: number
  source: 'initial' | 'manual' | 'service'
}

class AutoServisDB extends Dexie {
  cars!: Table<Car, number>
  items!: Table<MaintenanceItem, number>
  logs!: Table<MaintenanceLog, number>
  readings!: Table<MileageReading, number>

  constructor() {
    super('AutoServisDB')
    this.version(1).stores({
      cars: '++id, make, model, year, createdAt',
      items: '++id, carId, name, createdAt',
      logs: '++id, itemId, carId, doneAtDate',
    })
    this.version(2).stores({
      cars: '++id, make, model, year, createdAt',
      items: '++id, carId, name, createdAt',
      logs: '++id, itemId, carId, doneAtDate',
      readings: '++id, carId, recordedAt',
    }).upgrade(async tx => {
      // Seed odczytów z istniejących danych:
      // 1) aktualny przebieg każdego auta jako punkt "initial"
      // 2) każdy log serwisowy jako punkt "service"
      const cars = await tx.table('cars').toArray() as Car[]
      const logs = await tx.table('logs').toArray() as MaintenanceLog[]
      const seed: Array<Omit<MileageReading, 'id'>> = []
      for (const c of cars) {
        seed.push({
          carId: c.id!,
          mileage: c.currentMileage,
          recordedAt: c.mileageUpdatedAt ?? c.createdAt,
          source: 'initial',
        })
      }
      for (const l of logs) {
        seed.push({
          carId: l.carId,
          mileage: l.doneAtMileage,
          recordedAt: l.doneAtDate,
          source: 'service',
        })
      }
      if (seed.length > 0) {
        await tx.table('readings').bulkAdd(seed)
      }
    })
  }
}

export const db = new AutoServisDB()
