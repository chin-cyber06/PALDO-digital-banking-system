import { delay } from "../delay.js"
import { resetCurrentUserData } from "./auth.mock.js"

// Mock-only helper behind Settings > "Reset sample data".
export const devtoolsMock = {
  async resetData() {
    await delay(400)
    resetCurrentUserData()
  },
}
