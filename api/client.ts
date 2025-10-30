import { isTokenExpired } from "@/utils/jwtUtils";
import { AddSlotTrackRequest, AddSlotTrackResponse } from "@/utils/slotTrack"; // Adjust path
import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { refreshAccessToken } from "./refresh";

// Existing functions (unchanged)

const API = axios.create({
  // baseURL: "https://18.61.61.223",
  // baseURL: "http://18.61.61.223:4001",
   baseURL: "https://carer.sambhavnaclinic.com",
  headers: {
    "Content-Type": "application/json",
    "x-client-type": "app",
  },
  withCredentials: true,
});

// Existing interceptors (unchanged)
API.interceptors.request.use((config) => {
  const fullUrl = `${config.baseURL || ""}${config.url || ""}`;
  console.log("➡️ Request:", config.method?.toUpperCase(), fullUrl);
  console.log("Headers:", config.headers);
  console.log("Data:", config.data);
  return config;
});

API.interceptors.response.use(
  (response) => {
    console.log("✅ Response:", response.status, JSON.stringify(response.data));
    return response;
  },
  async (error) => {
    console.log("❌ Error:", error.message);
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        console.log("🔄 Attempting token refresh...");
        const newToken = await refreshAccessToken();
        
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return API(originalRequest);
        }
      } catch (refreshError) {
        console.log("❌ Token refresh failed:", refreshError);
        
        const { deleteTokens } = await import("@/utils/authUtils");
        const { router } = await import("expo-router");
        const { globalAlert } = await import("@/utils/globalAlert");
        
        globalAlert.showAlert(
          "Session Expired",
          "Please log in again.",
          "error",
          async () => {
            await deleteTokens();
            router.replace("/auth/login");
          }
        );
      }
    }
    
    return Promise.reject(error);
  }
);

API.interceptors.request.use(async (config) => {
  let token = await SecureStore.getItemAsync("accessToken");

  if (token && isTokenExpired(token, 300)) {
    token = await refreshAccessToken();
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

async function resolveLocalUri(uri: string, fileName: string): Promise<string> {
  return uri;
}

// export async function uploadDocument(fileUri: string, fileName: string, mimeType: string) {
//   try {
//     const token = await SecureStore.getItemAsync("accessToken");
//     const localUri = await resolveLocalUri(fileUri, fileName);

//     if (!localUri) throw new Error("File URI is empty");

//     const uploadResult = await FileSystem.uploadAsync(
//       // "http://13.49.57.128:4001/doc/v1/upload_doc",
//       "http://16.171.59.156:4001/doc/v1/upload_doc",
//       localUri,
//       {
//         fieldName: "file",
//         httpMethod: "POST",
//         headers: {
//           "x-client-type": "app",
//           ...(token ? { Authorization: `Bearer ${token}` } : {}),
//         },
//       }
//     );

//     if (uploadResult.status < 200 || uploadResult.status >= 300) {
//       throw new Error(`Upload failed: ${uploadResult.status} ${uploadResult.body}`);
//     }

//     return JSON.parse(uploadResult.body);
//   } catch (error) {
//     console.error("Error uploading document:", error);
//     throw error;
//   }
// }
export async function uploadDocument(fileUri: string, fileName: string, mimeType: string) {
  try {
    const token = await SecureStore.getItemAsync("accessToken");
    const localUri = await resolveLocalUri(fileUri, fileName);

    if (!localUri) throw new Error("File URI is empty");

    const formData = new FormData();
    formData.append("file", {
      uri: localUri,
      name: fileName,
      type: mimeType,
    } as any);

    const uploadResult = await API.post("/doc/v1/upload_doc", formData, {
      headers: {
        // ❗ Override default Content-Type for multipart
        "Content-Type": "multipart/form-data",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      onUploadProgress: (progressEvent) => {
        // Optional → progress %: (uploaded / total) * 100
        const progress = Math.round(
          (progressEvent.loaded / (progressEvent.total ?? 1)) * 100
        );
        console.log("Upload Progress:", progress);
      },
    });
    if (uploadResult.status < 200 || uploadResult.status >= 300) {
      throw new Error(`Upload failed: ${uploadResult.status} ${JSON.stringify(uploadResult.data)}`);
    }

    return uploadResult.data;
  } catch (error: any) {
    console.error("Error uploading document:", error.response || error);
    throw error;
  }
}
export async function getSlotDetails(id: string) {
  try {
    const response = await API.get(`/slot/v1/get_slot_details/${id}`);
    return response.data; // { msg, data }
  } catch (error) {
    console.error("Error fetching slot details:", error);
    throw error;
  }
}

export async function getCarrierSlots(params: {
  startDate: string;
  endDate: string;
  page?: number;
  limit?: number;
  slotView?: string;
  sortBy?: string;
  sortOrder?: string;
}) {
  try {
    const response = await API.post("/slot/v1/get_carrier_slot", {
      page: 1,
      limit: 20,
      slotView: "list",
      sortBy: "createdAt",
      sortOrder: "desc",
      ...params,
    });

    return response.data; // { msg, count, data, currentPage, totalPages }
  } catch (error) {
    console.error("Error fetching carrier slots:", error);
    throw error;
  }
}

export async function getTrackMaster() {
  try {
    const response = await API.get("/master/v1/get_track_master");
    return response.data; // { msg, data }
  } catch (error) {
    console.error("Error fetching track master:", error);
    throw error;
  }
}

export async function addSlotTrack(params: AddSlotTrackRequest): Promise<AddSlotTrackResponse> {
  try {
    const response = await API.post("/slot/v1/add_slot_track", params);
    return response.data; // { msg, data }
  } catch (error) {
    console.error("Error adding slot track:", error);
    throw error;
  }
}

export async function getSlotTrack(slotId: string) {
  try {
    const response = await API.get(`/slot/v1/get_slot_track/${slotId}`);
    return response.data; // { msg, data }
  } catch (error) {
    console.error("Error fetching slot track:", error);
    throw error;
  }
}

export async function getCarrierProfile() {
  try {
    const response = await API.get("/carrier/v1/carrier_profile");
    return response.data; // { msg, data }
  } catch (error) {
    console.error("Error fetching track master:", error);
    throw error;
  }
}

// Update carrier profile
export async function updateCarrierProfile(params: {
  email?: string;
  profileImage?: string;
  mobileNumber?: string;
  gender?: string;
}) {
  try {
    const response = await API.post("/carrier/v1/update_carrier", params);
    return response.data; // { msg, carrierId }
  } catch (error) {
    console.error("Error updating carrier:", error);
    throw error;
  }
}

export async function createLeave(params: {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  note: string;
  leaveType: string;
}) {
  try {
    const response = await API.post("/leave/v1/create_leave", params);
    return response.data;
  } catch (error) {
    console.error("Error creating leave:", error);
    throw error;
  }
}

export async function getLeaveMaster() {
  try {
    const response = await API.get("/master/v1/get_leave_master");
    return response.data;
  } catch (error) {
    console.error("Error fetching leave master:", error);
    throw error;
  }
}

export async function getLeaves(params: {
  search?: string;
  page?: number;
  limit?: number;
}) {
  try {
    const response = await API.post("/leave/v1/get_leaves", {
      search: "",
      page: 1,
      limit: 15,
      ...params,
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching leaves:", error);
    throw error;
  }
}

export async function attendanceLogin(carrierImage: string, attendanceId?: string) {
  try {
    const payload: any = { carrierImage };
    if (attendanceId) payload.attendanceId = attendanceId;
    
    console.log("🔍 Attendance Login Request:");
    console.log("Payload:", JSON.stringify(payload, null, 2));
    console.log("AttendanceId provided:", !!attendanceId);
    
    const response = await API.post("/timeSheet/v1/attendence_login", payload);
    return response.data;
  } catch (error) {
    console.error("Error with attendance login:", error);
    throw error;
  }
}

export async function getAttendance() {
  try {
    const response = await API.get("/timeSheet/v1/get_attendence");
    return response.data;
  } catch (error) {
    console.error("Error fetching attendance:", error);
    throw error;
  }
}

export async function updateEmploymentOrAvailability(params: {
  carrierId: string;
  employmentType?: string;
  availabilityStatus?: string;
}) {
  try {
    const response = await API.post("/carrier/v1/update-employment-or-availability", params);
    return response.data;
  } catch (error) {
    console.error("Error updating employment or availability:", error);
    throw error;
  }
}

export default API;