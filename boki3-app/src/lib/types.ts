export interface Settings{exam:string;planStart:string;skip:string[];rest:number[];target:number;book:string;examTime:string;arrive:string;venue:string;after:string;busy:string[];mig?:number}
export interface ChapterProgress{st:number;pg:string;memo:string;last:string}
export interface CardState{b:number;d:string;c:number;w:number;g?:number;t?:string}
export interface Custom{id:string;c:string;q:string;a:string}
export interface Mock{id:string;d:string;s:number}
export interface State{settings:Settings;chapters:Record<string,Partial<ChapterProgress>>;cards:Record<string,CardState>;log:Record<string,number>;done:Record<string,string[]>;custom:Custom[];mocks:Mock[]}
export type Key=keyof State
