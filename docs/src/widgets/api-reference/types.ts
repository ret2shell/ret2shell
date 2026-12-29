export interface ApiBehaviorSpec {
  name: string;
  description: string;
}

export interface ApiFieldSpec {
  name: string;
  type: string;
  description: string;
  required?: boolean;
  example?: string;
  defaultValue?: string;
}

export interface ApiBlockSpec {
  status?: number | number[];
  label?: string;
  description?: string;
  fields?: ApiFieldSpec[];
  example?: string;
}

export interface ApiErrorSpec {
  status: number | number[];
  title: string;
  description: string;
  body?: string;
}

export interface ApiEndpointSpec {
  id?: string;
  method: string;
  uri: string;
  summary?: string;
  auth?: ApiBehaviorSpec[];
  data?: ApiBehaviorSpec[];
  query?: ApiFieldSpec[];
  body?: ApiBlockSpec[];
  responses: ApiBlockSpec[];
  errors?: ApiErrorSpec[];
  notes?: string[];
}

export interface ApiEndpointGroupSpec {
  title: string;
  description?: string;
  items: ApiEndpointSpec[];
}

export interface MiddlewareCategorySpec {
  title: string;
  description?: string;
  items: ApiBehaviorSpec[];
}
