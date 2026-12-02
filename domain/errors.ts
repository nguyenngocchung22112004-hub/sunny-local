export class DomainError extends Error {
  code:number;
  constructor(message:string,code=400){super(message);this.name='DomainError';this.code=code;}
}
export function requireValue(condition:any,message:string,code=400):asserts condition {
  if(!condition)throw new DomainError(message,code);
}
export function integer(value:any,min=0,max=Number.MAX_SAFE_INTEGER){
  requireValue(Number.isSafeInteger(value)&&value>=min&&value<=max,'Invalid integer');return value as number;
}
