//voy a agregar el cookie y token a este index.mjs

import './inicial.env.mjs' //--> para cargar las variables de entorno
import express from 'express'
import cookieParser from 'cookie-parser'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import pool from './conexion.bd.mjs'

//una vez ya completado las funciones de cada API, hay que importar para usarlo en el index.mjs
import {
    obtenerRegistros,
    obtenerRegistroPorId,
    altoProducto,
    modificarRegistro,
    eliminarRegistro
} from './funciones.mjs'


//creo un servidor const PUERTO = 3000 <-- antes
// Ahora va a ver unos cambios del PUERTO

const PUERTO = process.env.PUERTO || 5000

const app = express()
app.use(express.json()) //<-- este api va a mandar datos de tipo JSON por el cuerpo

// Voy a agregar Nuevas "app.use" para cookies y token, visto en clase
app.use(express.urlencoded({ extended: true })) //<-- va ser el body
app.use(cookieParser(process.env.FIRMAR_COOKIE))//<-- la va a guardar en signedCookies - cookies


// Voy a agregar un Middleware que se va a ejecutar antes de entrar a /admin
function compobarToken(req, res, next) {
    //Obtengo el token de las cookies
    const token = req.signedCookies['token']
    jwt.verify(token, process.env.FIRMAR_JWT, (error, payload) => {
        //Si el token no es valido
        if (error) return res.redirect('/login')
        //Y si es valido lo dejo pasar
        next()
    })
}

app.post('/registrar', async (req, res) => {
    const { usuario, pass } = req.body
    if (!usuario || !pass) {
        return res.sendStatus(400)
    }
    try {
        const salt = bcrypt.genSaltSync(10)
        const hashingPass = bcrypt.hashSync(pass, salt)
        const resultado = await pool.query(
            'INSERT INTO usuarios (username, password_hash) VALUES ($1,$2)',
            [usuario, hashingPass]
        )
        if (resultado.rowCount > 0) {
            res.redirect('/login') // Redirigido al usuario al usuario a la pagina de login
        } else {
            res.sendStatus(500)
        }
    } catch (error) {
        console.log(error)
        res.sendStatus(500)
    }
})

//algo esta fallando y nose que esta pasando
/*
app.post('/registrar', async (req, res) => {
    const { usuario, pass } = req.body
    if (!usuario || !pass) {
        return res.sendStatus(400)
    }
    try {
        const salt = bcrypt.genSaltSync(10)
        const hashingPass = bcrypt.hashSync(pass, salt)
        const resultado = await pool.query(
            'INSERT INTO usuarios (username, password_hash) VALUES ($1,$2)',
            [usuario, hashingPass]
        )
        if (resultado.rowCount > 0) {
            res.redirect('/login') // Redirigido al usuario al usuario a la pagina de login
        } else {
            res.sendStatus(500)
        }
    } catch (error) {
        console.log(error)
        res.sendStatus(500)
    }
})

*/




app.post('/autenticar', (req, res) => {
    const { usuario, pass } = req.body
    //-> va a consultar en la BD

    const datosPayload = {
        usuario: 'admin',
        rol: 0
    }
    if (true) {
        jwt.sign(datosPayload, process.env.FIRMAR_JWT, { expiresIn: '2h' }, (error, token) => {
            if (error) return res.redirect('/login')

            res.cookie('token', token, {
                sameSite: 'lax',
                httpOnly: true,
                secure: false,
                signed: true
            })

            return res.redirect('/admin')

        })
    }
})

//Admin
app.use('/admin',compobarToken,express.static('./fronts/front-admin'))

//login
app.use('/login',express.static('./fronts/front-login'))


app.get('/api/v1/registros', obtenerRegistros)//--> '/api/v1/registros' sera una ruta que se va a llamar

//2° el segundo GET va mostrar los id de los datos de Registros.mjs
app.get('/api/v1/registros/:id', obtenerRegistroPorId)

//3° el POST para crear un nuevo registro
app.post('/api/v1/registros', altoProducto)

//4° el PUT sirve para modificar un registro que ya existe
app.put('/api/v1/registros/:id', modificarRegistro)

//5° el DELETE para eliminar un registro
app.delete('/api/v1/registros/:id', eliminarRegistro)

// pero antes de ejecutar hay que importar las funciones de los 5 API

app.listen(PUERTO, () => {
    console.log(`Servidor escuchando en el puerto ${PUERTO}`)
})