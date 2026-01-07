const SHEETDB_API = import.meta.env.VITE_SHEETDB_API || 'https://sheetdb.io/api/v1/0c25cgh16kubf'

export const saveBookingToSheet = async (bookingData) => {
  try {
    const response = await fetch(SHEETDB_API, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        data: [bookingData]
      })
    })

    if (!response.ok) {
      throw new Error(`SheetDB error: ${response.status}`)
    }

    const result = await response.json()
    return { success: true, data: result }
  } catch (error) {
    console.error('Failed to save to SheetDB:', error)
    return { success: false, error: error.message }
  }
}

export const isSheetDBConfigured = () => !!SHEETDB_API
