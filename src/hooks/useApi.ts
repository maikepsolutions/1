import { useState } from "react";

const AI_URL = "http://localhost:5001";

export function useApi() {

  const [aiOnline,setAiOnline] = useState(false);

  async function checkAI() {

    try{

      const res = await fetch(AI_URL + "/health");

      if(!res.ok) return false;

      const data = await res.json();

      if(data.status === "ok" || data.status === "online"){
        setAiOnline(true);
        return true;
      }

      return false;

    }catch(e){

      setAiOnline(false);
      return false;

    }

  }

  async function request(endpoint:string, options:any={}){

    const res = await fetch(AI_URL + endpoint,{
      headers:{
        "Content-Type":"application/json"
      },
      ...options
    });

    return res.json();

  }

  return{
    request,
    checkAI,
    aiOnline
  }

}