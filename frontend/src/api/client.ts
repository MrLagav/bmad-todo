import axios from 'axios'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Surface structured API errors — gives TanStack Query consistent error objects
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // axios wraps network errors; error.response is undefined for network failures
    return Promise.reject(error)
  },
)

export default apiClient
