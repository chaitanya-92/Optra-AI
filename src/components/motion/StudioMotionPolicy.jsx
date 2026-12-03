import React,{createContext,useContext,useMemo} from 'react';
import {MotionConfig,useReducedMotion} from 'motion/react';
import {studioMotionPolicy} from './studioMotionPolicy.js';
const MotionPreference=createContext(70);
export function StudioMotionProvider({intensity=70,children}){
 return <MotionPreference.Provider value={intensity}><MotionConfig reducedMotion={intensity===0?'always':'user'}>{children}</MotionConfig></MotionPreference.Provider>;
}
export function useStudioMotion(){
 const intensity=useContext(MotionPreference),reduced=useReducedMotion();
 return useMemo(()=>studioMotionPolicy(intensity,reduced),[intensity,reduced]);
}
