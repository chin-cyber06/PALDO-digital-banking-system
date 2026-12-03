import { ApiError } from "~~/shared/errors.js"

// Sample-data reset only exists in mock mode.
export const devtoolsService = {
  async resetData() {
    throw new ApiError({ code: "NOT_AVAILABLE", message: "Resetting sample data is only available in demo mode." })
  },
}
