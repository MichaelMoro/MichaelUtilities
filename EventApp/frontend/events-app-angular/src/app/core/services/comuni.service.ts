import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay } from 'rxjs';

export interface Comune {
  nome: string;
  provincia: { nome: string };
  regione: { nome: string };
}

@Injectable({
  providedIn: 'root'
})
export class ComuniService {
  private comuni$: Observable<string[]>;

  constructor(private http: HttpClient) {
    // shareReplay(1) — carica il file una sola volta
    this.comuni$ = this.http.get<Comune[]>('/assets/comuni.json').pipe(
      map(comuni => comuni.map(c => c.nome).sort()),
      shareReplay(1)
    );
  }

  getComuniNames(): Observable<string[]> {
    return this.comuni$;
  }

  filterComuni(query: string): Observable<string[]> {
    return this.comuni$.pipe(
      map(comuni =>
        comuni
          .filter(nome => nome.toLowerCase().startsWith(query.toLowerCase()))
          .slice(0, 10) // max 10 risultati
      )
    );
  }
}