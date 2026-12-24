import { gql } from "@apollo/client";

//TERMINOS
export const GET_TERMINO = gql`
    query getTermino($slug:String){
        getTermino(slug:$slug){
            id
            title
            content
            slug
            tags
            category
            description
            image

        }
    }
`

//USER
export const GET_USER = gql`
    query getUser{
        getUser{
            name
            apellido
            email
            vehiculos
            avatar
            role
            ciudad 
            pais
            id
            cotizaciones
            almacen
            marcas
        }
    }
`
export const GET_ONE_USER = gql`
    query getOneUser($id:ID){
      getOneUser(id:$id){
            name
            ciudad 
            pais
            id
            cotizaciones
            avatar
            marcas
            almacen
        }
    }
`

//ALMACENES
export const GET_ALMACENES = gql`
query getAlmacenes {
    getAlmacenes {
    nombre
    marcas
    tipo
    ciudad
    pais
    id
    direccion
    celular
    repuestos
  }
}
`;
export const GET_ALMACENS = gql`
query getAlmacens($split:Int) {
    getAlmacens(split:$split) {
    nombre
    marcas
    tipo
    ciudad
    pais
    id
    direccion
    celular
    repuestos
  }
}
`;
export const GET_ONE_NEGOCIO = gql`
  query getOneNegocio($id:ID){
    getOneNegocio(id:$id){
      nombre
    marcas
    tipo
    ciudad
    pais
    celular
    direccion
    }

  }
`
//PRODUCTOS
export const GET_PRODUCTOS = gql`
query getProductos {
getProductos {
    titulo
    precio
    id
    imagen
  }
}
`;
export const GET_ONE_PRODUCT = gql`
  query getOneProducto($id:ID){
    getOneProducto(id:$id){
     titulo
     imagen
     precio
     id
     garantia
     user
     descripcion
     linkpago
    }

  }
`


//TALLERES
export const GET_TALLERES = gql`
  query getTalleres {
    getTalleres {
      nombre
      marcas
      tipo
      ciudad
      pais
      id
      direccion
      celular
      repuestos
    }
  }
`;




//PREGUNTAS/COTIZACIONES
export const GET_PREGUNTAS = gql`
query getBusquedaPreguntas($word:String) {
  getBusquedaPreguntas(word:$word) {
   titulo
   marca
   userName
   referencia
   id
   fecha
  }
}
`;
export const GET_PREV_PREGUNTAS = gql`
query getPreguntas($limit:Int, $marca:String) {
  getPreguntas(limit:$limit, marca:$marca) {
   titulo
   marca
   userName
   referencia
   id
   fecha
   cotizaciones

  }
}
`;
export const GET_ONE_PREGUNTA = gql`
  query getOnePregunta($id:ID){
    getOnePregunta(id:$id){
    titulo
    marca
    referencia
    fecha
    celular
    cotizaciones
   imagen
   id
    }

  }
`
export const GET_COTIZACIONES = gql`
query getCotizaciones($id:ID) {
  getCotizaciones(id:$id) {
   descripcion
   marca
   garantia
   precio
   id
   user
   celular
   stock
   envio
   estado
  }
}
`
export const GET_COTIZACIONES_USER = gql`
query getCotizacionesUser($id:ID, $limit:Int) {
  getCotizacionesUser(id:$id, limit:$limit) {
   descripcion
   marca
   garantia
   precio
   id
   user
   celular
   stock
   envio
   pregunta
   estado
  }
}
`
export const GET_AVATAR_USER = gql`
query getAvatar($id:ID) {
  getAvatar(id:$id) {
            avatar
            name
            ciudad
            celular
            almacen
            direccion
            
  }
}`


export const GET_BATALLAS = gql`
  query getBatallas{
    getBatallas{
      carroUno
      carroDos
      carroUnoImg
      carroDosImg
      carroUnoVotos
      carroDosVotos
      carroUnoId
      carroDosId
      id
    }
  }
`

export const GET_ALMACENES_REPUESTOS = gql`
query getAlmacenesRepuestos {
  getAlmacenesRepuestos {
    nombre
    marcas
    categorias
    ciudad
   id
    fotoperfil
    barrio
  }
}
`
export const GET_ALMACEN_REPUESTOS = gql`
query getAlmacenRepuestos($id:ID) {
  getAlmacenRepuestos(id:$id) {
    nombre
    marcas
    categorias
    ciudad
   id
    fotoperfil
    barrio
    descripcion
    direccion
    calidades
    ubicacionmaps
    celular
  }
}
`;
export const GET_BUSQUEDA_ALMACENES = gql`
query getBusquedaAlmacenes($categoria:String, $marca:String) {
  getBusquedaAlmacenes(categoria:$categoria, marca:$marca) {
    nombre
    marcas
    categorias
    ciudad
   id
    fotoperfil
    barrio
  }
}
`;
export const GET_ALMACENES_BY_CATEGORIA = gql`
query getAlmacenesByCategoria($categoria:String) {
  getAlmacenesByCategoria(categoria:$categoria) {
    nombre
    marcas
    categorias
    ciudad
   id
    fotoperfil
    barrio
  }
}
`;
export const GET_ALMACENES_RECOMENDADOS = gql`
query getAlmacenesRecomendados {
  getAlmacenesRecomendados {
    nombre
    marcas
    categorias
    ciudad
   id
    fotoperfil
    barrio
  }
}
`;
export const GET_OPINIONES = gql`
query getOpiniones($id:ID) {
  getOpiniones(id:$id) {
    email
    calificacion
    descripcion
    id
    fecha
    foto
    nombre
    marca
    referencia
    servicios
    pagina
  }
}
`;
export const GET_CALIFICACION_OPINIONES = gql`
query getCalificacionOpiniones($id:ID) {
  getCalificacionOpiniones(id:$id) 
}
`;

export const GET_ALL_REVISIONES = gql`
  query getAllRevisiones($page: Int!, $limit: Int!) {
    getAllRevisiones(page: $page, limit: $limit) {
      id
      fecha
      marca
      referencia
      descripcion
      servicios
      celular
      almacen {
      nombre
      fotoperfil
      userName
      revisiones
    }
    }
  }
`;
export const GET_REVISIONES= gql`
query getRevisiones($id:ID) {
  getRevisiones(id:$id) {
    id
    fecha
    marca
    referencia
    descripcion
    servicios
  }
}
`;
//CARROS
export const GET_VEHICLES = gql`
  query getCars{
    getCars{
      tipo
      marca
      id
      imagen
      cilindraje
      referencia
      modelo
      presupuesto
    }
  }
`

//GASTOS


export const GET_GASTOS_MONTH = gql`
  query getGastosMonth($id:ID){
    getGastosMonth(id:$id){
      tipo
      dineroGastado
      id
    }
  }
`
export const GET_ALL_ADMIN_ACCION = gql`
  query getAllAdminAccion{
    getAllAdminAccion{
      tipo
      almacen
      fecha
      id
    }
  }
`
export const GET_RECORDATORIOS = gql`
    query getRecordatorios($id:ID){
        getRecordatorios(id:$id){
            tipo
            fechaInicial
            fechaFinal
            kilometrajeInicial
            kilometrajeFinal
            id
        }
    }
`
export const GET_ALL_GASTOS = gql`
  query getAllGastos($id:ID){
    getAllGastos(id:$id){
      tipo
      dineroGastado
      fecha
      id
      vehiculo
    }
  }
`

export const GET_ONE_NEGOCIOVDOS = gql`
  query getOneNegocioVDos($userName:String){
    getOneNegocioVDos(userName:$userName){
      nombre
      direccion
      fotoperfil
      facebook
      instagram
      paginaweb
      categorias
      whatsapp
      telefono
      localidad
      ciudad
      pais
      acercanegocio
      sponsored
      nivelnegocio
      horario
      ubicacionmaps
      visitaswhatsapp
      opiniones
      numerocalificacionesmaps
      promediocalificacionesmaps
      urltallermaps
      id
      marcasAutos
      tipo
      fotossecundarias
      userName
      revisiones
      coordenadas
      indicativo
      vehiculo
      email
    }
  }
`
export const GET_NEGOCIOSVDOS_BY_TIPO= gql`
  query getNegociosVDosByTipo($tipo:String){
    getNegociosVDosByTipo(tipo:$tipo){
      nombre
      direccion
      fotoperfil
      facebook
      instagram
      paginaweb
      categorias
      whatsapp
      telefono
      localidad
      ciudad
      pais
      acercanegocio
      sponsored
      nivelnegocio
      horario
      ubicacionmaps
      visitaswhatsapp
      opiniones
      numerocalificacionesmaps
      promediocalificacionesmaps
      urltallermaps
      id
      marcasAutos
      tipo
      fotossecundarias
      userName
      revisiones
      coordenadas
      indicativo
      vehiculo
      email
    }
  }
`
export const GET_NEGOCIOSVDOS_BY_SERVICIO= gql`
  query getNegociosVDosByServicio($tipo:String){
    getNegociosVDosByServicio(tipo:$tipo){
      nombre
      direccion
      fotoperfil
      categorias
      ciudad
      pais
      horario
      id
      tipo
      userName
      lat
      lng
      numerocalificacionesmaps
    }
  }
`
export const GET_SEARCH= gql`
  query getSearch($text:String){
    getSearch(text:$text){
      nombre
      direccion
      fotoperfil
      categorias
      ciudad
      pais
      horario
      id
      tipo
      userName
      lat
      lng
      numerocalificacionesmaps

    }
  }
`
export const GET_NEGOCIOVDOS_BY_EMAIL = gql`
  query getNegocioVDosByEmail($email:String){
    getNegocioVDosByEmail(email:$email)
  }
`
export const GET_WHATSAPP_NEGOCIO = gql`
query getWhatsappNegocio($id:ID){
  getWhatsappNegocio(id:$id)
}
`
export const GET_STADISTICS_HALFMONTH = gql`
query getStadisticsHalfMonth($id:ID){
  getOneNegocioVDos(id:$id){
    visitas
    visitaswhatsapp
    vecescompartido
    visitasmapa
    impresion
  }
}
`
export const GET_ALL_ARTICULOS = gql`
  query getAllArticulos{
    getAllArticulos{
      tituloPrincipal
      autor
      fecha
      id
      tiempoLectura
      subtituloPrincipal
      imgPrincipal
      palabrasClave

      tituloParrafoUno
      parrafoUno
      parrafoUnoDos
      parrafoUnoTres
      imgParrafoUno

      tituloParrafoDos
      parrafoDos
      parrafoDosDos
      parrafoDosTres
      imgParrafoDos

      tituloParrafoTres
      parrafoTres
      parrafoTresDos
      parrafoTresTres
      imgParrafoTres

      tituloParrafoCuatro
      parrafoCuatro
      parrafoCuatroDos
      parrafoCuatroTres
      imgParrafoCuatro

      tituloParrafoCinco
      parrafoCinco
      parrafoCincoDos
      parrafoCincoTres
      imgParrafoCinco

      tituloParrafoSeis
      parrafoSeis
      parrafoSeisDos
      parrafoSeisTres
      imgParrafoSeis
    }
  }
`
export const GET_ARTICULOS_BLOG = gql`
  query getArticulosBlog{
    getArticulosBlog{
      tituloPrincipal
      fecha
      id
      tiempoLectura
      imgPrincipal
      tema
      vistas

    }
  }
`

export const GET_ARTICULO = gql`
  query getArticulo($id:ID){
    getArticulo(id:$id){
      tituloPrincipal
      autor
      fecha
      id
      tiempoLectura
      subtituloPrincipal
      imgPrincipal
      vistas
      tema
      palabrasClave
      descripcion
      keywords

      tituloParrafoUno
      parrafoUno
      parrafoUnoDos
      parrafoUnoTres
      imgParrafoUno
      videoUrlUno


      tituloParrafoDos
      parrafoDos
      parrafoDosDos
      parrafoDosTres
      imgParrafoDos
      videoUrlDos


      tituloParrafoTres
      parrafoTres
      parrafoTresDos
      parrafoTresTres
      imgParrafoTres
      videoUrlTres

      tituloParrafoCuatro
      parrafoCuatro
      parrafoCuatroDos
      parrafoCuatroTres
      imgParrafoCuatro
      videoUrlCuatro

      tituloParrafoCinco
      parrafoCinco
      parrafoCincoDos
      parrafoCincoTres
      imgParrafoCinco
      videoUrlCinco

      tituloParrafoSeis
      parrafoSeis
      parrafoSeisDos
      parrafoSeisTres
      imgParrafoSeis
      videoUrlSeis

    }
  }
`

export const GET_VISTAS_ARTICULO = gql`
query getVistasArticulo($id:ID){
  getVistasArticulo(id:$id)
}
`

export const GET_CONSUMOS = gql`
query getConsumos{
  getConsumos{
    fecha
    consumo
    galon
  }
}
`
export const GET_REPORTS_PRICE = gql`
query getReportsPrice($gasolinera:String){
  getReportsPrice(gasolinera:$gasolinera){
    fecha
    precio
    nombre
    combustible
    gasolinera
    id
  }
}
`
export const CHECK_VERIFY_USERNAME = gql`
query verifyAccountCheck($userName:String){
  verifyAccountCheck(userName:$userName)
}
`

export const GET_NEGOCIOVDOS_ONE = gql`
    query getNegocioVDosOne{
      getNegocioVDosOne{
        nombre
      direccion
      fotoperfil
      facebook
      instagram
      paginaweb
      categorias
      whatsapp
      telefono
      localidad
      ciudad
      pais
      acercanegocio
      sponsored
      nivelnegocio
      horario
      ubicacionmaps
      visitaswhatsapp
      opiniones
      numerocalificacionesmaps
      promediocalificacionesmaps
      urltallermaps
      id
      marcasAutos
      tipo
      fotossecundarias
      userName
        }
    }
`

// ── Cotizaciones con varios talleres (respuesta desde enlace) ──
const CAMPOS_RESPUESTA_COTIZACION = `
  tipo
  precioDesde
  precioHasta
  incluye
  valorRevision
  disponibilidad
  nota
  fecha
`;
const CAMPOS_SOLICITUD_COTIZACION = `
  servicio
  trabajos
  detalle
  marca
  modelo
  anio
  kilometraje
  localidad
  urgencia
  nombre
  fecha
`;
export const GET_COTIZACION_TALLER = gql`
  query getCotizacionTaller($token: String!) {
    getCotizacionTaller(token: $token) {
      numTalleres
      solicitud { ${CAMPOS_SOLICITUD_COTIZACION} }
      taller { id nombre userName fotoperfil respuesta { ${CAMPOS_RESPUESTA_COTIZACION} } }
    }
  }
`;
export const GET_COTIZACION_CLIENTE = gql`
  query getCotizacionCliente($token: String!) {
    getCotizacionCliente(token: $token) {
      solicitud { ${CAMPOS_SOLICITUD_COTIZACION} }
      talleres {
        id nombre userName fotoperfil localidad whatsapp telefono indicativo promediocalificacionesmaps
        respuesta { ${CAMPOS_RESPUESTA_COTIZACION} }
      }
    }
  }
`;
