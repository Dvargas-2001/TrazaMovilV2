import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { TipoUsuario, Usuario } from '../models/models';

interface UsuarioRegistro {
  usuario: string;
  password: string;
  tipo: TipoUsuario;
  nombre: string;
}

const KEY_USUARIOS = 'usuarios_registrados';
const KEY_USUARIO_ACTUAL = 'usuario_actual';

const USUARIOS_SEED: UsuarioRegistro[] = [
  { usuario: 'conductor01', password: '1234', tipo: 'CONDUCTOR', nombre: 'Conductor Demo' },
  { usuario: 'ciudadano01', password: '1234', tipo: 'CIUDADANO', nombre: 'Ciudadano Demo' }
];

@Injectable({ providedIn: 'root' })
export class AuthService {

  private async obtenerUsuarios(): Promise<UsuarioRegistro[]> {
    const { value } = await Preferences.get({ key: KEY_USUARIOS });
    if (!value) {
      await Preferences.set({ key: KEY_USUARIOS, value: JSON.stringify(USUARIOS_SEED) });
      return [...USUARIOS_SEED];
    }
    return JSON.parse(value);
  }

  private async guardarUsuarios(lista: UsuarioRegistro[]): Promise<void> {
    await Preferences.set({ key: KEY_USUARIOS, value: JSON.stringify(lista) });
  }

  async validar(usuario: string, password: string): Promise<Usuario | null> {
    const lista = await this.obtenerUsuarios();
    const registro = lista.find(u => u.usuario === usuario && u.password === password);
    if (!registro) return null;

    const user: Usuario = { usuario: registro.usuario, tipo: registro.tipo, nombre: registro.nombre };
    await Preferences.set({ key: KEY_USUARIO_ACTUAL, value: JSON.stringify(user) });
    return user;
  }

  async existeUsuario(usuario: string): Promise<boolean> {
    const lista = await this.obtenerUsuarios();
    return lista.some(u => u.usuario === usuario);
  }

  async registrarUsuario(
    usuario: string,
    password: string,
    nombre: string,
    tipo: TipoUsuario
  ): Promise<{ ok: boolean; mensaje: string }> {
    if (!usuario || !password || !nombre) {
      return { ok: false, mensaje: 'Todos los campos son obligatorios.' };
    }
    const lista = await this.obtenerUsuarios();
    if (lista.some(u => u.usuario === usuario)) {
      return { ok: false, mensaje: 'Ese usuario ya existe. Elige otro.' };
    }
    lista.push({ usuario, password, tipo, nombre });
    await this.guardarUsuarios(lista);
    return { ok: true, mensaje: 'Cuenta creada correctamente. Ya puedes iniciar sesión.' };
  }

  async recuperarPassword(
    usuario: string,
    nuevaPassword: string
  ): Promise<{ ok: boolean; mensaje: string }> {
    const lista = await this.obtenerUsuarios();
    const idx = lista.findIndex(u => u.usuario === usuario);
    if (idx === -1) {
      return { ok: false, mensaje: 'No existe una cuenta con ese usuario.' };
    }
    lista[idx].password = nuevaPassword;
    await this.guardarUsuarios(lista);
    return { ok: true, mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }

  async obtenerUsuarioActual(): Promise<Usuario | null> {
    const { value } = await Preferences.get({ key: KEY_USUARIO_ACTUAL });
    return value ? JSON.parse(value) : null;
  }

  async esConductor(): Promise<boolean> {
    const u = await this.obtenerUsuarioActual();
    return u?.tipo === 'CONDUCTOR';
  }

  async esCiudadano(): Promise<boolean> {
    const u = await this.obtenerUsuarioActual();
    return u?.tipo === 'CIUDADANO';
  }

  async cerrarSesion(): Promise<void> {
    await Preferences.remove({ key: KEY_USUARIO_ACTUAL });
  }
}