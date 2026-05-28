import { SamajMasterM } from "@/types/SamajMasterM";
import { axiosCon } from "./AxiosConnection";
import { SamajUserM } from "@/types/SamajUserM";
import { SamajFamilyM } from "@/types/SamajFamilyM";
import { StateMasterM } from "@/types/State";
import { CityM } from "@/types/City";
import { LoginM } from "@/types/Login";
import { RoleM } from "@/types/Role";
import { EventM } from "@/types/EventM";
import { EventRegM } from "@/types/EventRegM";
import { Eventgallery } from "@/types/Eventgallery";


const API_URL = process.env.EXPO_PUBLIC_API_URL;

function parseResponse(data: any): any {
  if (typeof data !== "string") return data;
  try { return JSON.parse(data); } catch { return data; }
}

export const API = {
  uploadImage: async (imageUri: string) => {
    const formData = new FormData();
    const fileName = `img_${Date.now()}.jpg`;
    formData.append("file", {
      uri: imageUri,
      name: fileName,
      type: "image/jpeg",
    } as any);
    const res = await axiosCon.post(`${API_URL}/FileUpload/UPLOAD`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return parseResponse(res.data);
  },
};

export const SamajMasterAPI = {
  getAll: async (): Promise<SamajMasterM[]> => {
    const res = await axiosCon.get(`${API_URL}/SamajMaster`);
    return parseResponse(res.data);
  },
  save: async (data: SamajMasterM): Promise<any> => {
    const res = await axiosCon.post(`${API_URL}/SamajMaster`, [data]);
    return parseResponse(res.data);
  },
  getId: async (Id: string): Promise<SamajMasterM[]> => {
    const res = await axiosCon.get(`${API_URL}/SamajMaster/SamajId/${Id}`);
    return parseResponse(res.data);
  },
};

export const SamajUserAPI = {
  getAll: async (): Promise<SamajUserM[]> => {
    const res = await axiosCon.get(`${API_URL}/SamajUser`);
    return parseResponse(res.data);
  },
  getusername: async (username: string): Promise<SamajUserM[]> => {
    const res = await axiosCon.get(`${API_URL}/SamajUser/UserName/${username}`);
    return parseResponse(res.data);
  },
  save: async (data: SamajUserM): Promise<any> => {
    const res = await axiosCon.post(`${API_URL}/SamajUser`, data);
    return parseResponse(res.data);
  },
  update: async (data: SamajUserM): Promise<any> => {
    const res = await axiosCon.post(`${API_URL}/SamajUser`, data);
    return parseResponse(res.data);
  },
  getApv: async (samajId: string): Promise<SamajUserM[]> => {
    const res = await axiosCon.get(`${API_URL}/SamajUser/Approval/Get/${samajId}`);
    return parseResponse(res.data);
  },
  saveApv: async (data: SamajUserM): Promise<any> => {
    const res = await axiosCon.post(`${API_URL}/SamajUser/Post/Approval`, data);
    return parseResponse(res.data);
  },
};

export const SamajFamilyAPI = {
  getAll: async (): Promise<SamajFamilyM[]> => {
    const res = await axiosCon.get(`${API_URL}/SamajFamily`);
    return parseResponse(res.data);
  },
  save: async (data: SamajFamilyM): Promise<any> => {
    const res = await axiosCon.post(`${API_URL}/SamajFamily`, [data]);
    return parseResponse(res.data);
  },
};

export const StateMasterAPI = {
  getAll: async (): Promise<StateMasterM[]> => {
    const res = await axiosCon.get(`${API_URL}/StateMaster`);
    return parseResponse(res.data);
  },
  getCities: async (stateId: string): Promise<CityM[]> => {
    const res = await axiosCon.get(`${API_URL}/StateMaster/City/${stateId}`);
    return parseResponse(res.data);
  },
};

export const LoginAPI = {
  save: async (data: LoginM): Promise<any> => {
    const res = await axiosCon.post(`${API_URL}/Login`, data);
    return parseResponse(res.data);
  },
};


export const RoleAPI = {
  getAll: async (): Promise<RoleM[]> => {
    const res = await axiosCon.get(`${API_URL}/RoleMaster`);
    return parseResponse(res.data);
  },
  save: async (data: RoleM): Promise<any> => {
    const res = await axiosCon.post(`${API_URL}/RoleMaster`, data);
    return parseResponse(res.data);
  },
};
export const EventAPI = {
  getAll: async (): Promise<EventM[]> => {
    const res = await axiosCon.get(`${API_URL}/Event`);
    return parseResponse(res.data);
  },
  save: async (data: EventM): Promise<any> => {
    // Backend expects EventM[] (array), not a single object
    const res = await axiosCon.post(`${API_URL}/Event`, [data]);
    return parseResponse(res.data);
  },
};export const EventRegApi = {
  getAll: async (): Promise<EventRegM[]> => {
    const res = await axiosCon.get(`${API_URL}/EventReg`);
    return parseResponse(res.data);
  },
  save: async (data: EventRegM): Promise<any> => {
    // Backend expects EventRegM[] (array)
    const res = await axiosCon.post(`${API_URL}/EventReg`, [data]);
    return parseResponse(res.data);
  },
};export const ForgetPasswordAPI = {
  /** POST /api/ForgetPassword/SendOtp — returns the OTP string */
  sendOtp: async (email: string): Promise<string> => {
    const res = await axiosCon.post(`${API_URL}/ForgetPassword/SendOtp`, { MailTo: email });
    return parseResponse(res.data);
  },
  /** POST /api/ForgetPassword — resets the password */
  resetPassword: async (data: { Id: string; UserName: string; Password: string }): Promise<any> => {
    const res = await axiosCon.post(`${API_URL}/ForgetPassword`, data);
    return parseResponse(res.data);
  },
};

export const EventGalleryApi = {
  getAll: async (): Promise<Eventgallery[]> => {
    const res = await axiosCon.get(`${API_URL}/EventGallery`);
    return parseResponse(res.data);
  },
  save: async (data: Eventgallery): Promise<any> => {
    // Backend expects EventGallery[] (array)
    const res = await axiosCon.post(`${API_URL}/EventGallery`, [data]);
    return parseResponse(res.data);
  },
};