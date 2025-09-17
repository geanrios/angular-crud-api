require('dotenv').config(); // <== Importante estar no topo

const express = require('express');
const { body, validationResult } = require('express-validator');

const pool = require('./db');

const app = express();
const port = 3000;

app.use(express.json());

//NESTJS (TypeORM, JWT e PageGuard)

//FRONT
//Angular (Routeamento)
//Definar a rota (users no front, se clicar pra editar o usuario alterar url para users/:id, voltando pra listagem)
//Paginação + ordenar dos registros da tabela

app.post('/users',
  [
    body('name').notEmpty().withMessage('Nome é obrigatório'),
    body('email').isEmail().withMessage('Email inválido'),
    body('cpf')
      .notEmpty().withMessage('CPF é obrigatório')
      .isLength({ min: 11, max: 11 }).withMessage('CPF deve ter exatamente 11 dígitos')
      .matches(/^\d+$/).withMessage('CPF deve conter apenas números')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, cpf } = req.body;

    try {
      // Verificar se CPF já existe
      const { rows } = await pool.query('SELECT * FROM users WHERE cpf = $1', [cpf]);
      if (rows.length > 0) {
        return res.status(400).json({ message: 'CPF já cadastrado' });
      }

      const result = await pool.query(
        'INSERT INTO users (name, email, cpf) VALUES ($1, $2, $3) RETURNING *',
        [name, email, cpf]
      );

      res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Erro interno do servidor' });
    }
  }
);


app.get('/users', async (req, res) => {
  const { cpf } = req.query;

  try {
    if (cpf) {
      const { rows } = await pool.query('SELECT * FROM users WHERE cpf = $1', [cpf]);
      if (rows.length > 0) {
        return res.json(rows[0]);
      } else {
        return res.status(404).json({ message: 'Usuário não encontrado' });
      }
    }

    const { rows } = await pool.query('SELECT * FROM users');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});


app.put('/users/cpf/:cpf',
  [
    body('name').notEmpty().withMessage('Nome é obrigatório'),
    body('email').isEmail().withMessage('Email inválido')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const cpf = req.params.cpf;
    const { name, email } = req.body;

    try {
      const result = await pool.query(
        'UPDATE users SET name = $1, email = $2 WHERE cpf = $3 RETURNING *',
        [name, email, cpf]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ message: 'Usuário não encontrado' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Erro interno do servidor' });
    }
  }
);


app.delete('/users/cpf/:cpf', async (req, res) => {
  const cpf = req.params.cpf;

  try {
    const result = await pool.query(
      'DELETE FROM users WHERE cpf = $1 RETURNING *',
      [cpf]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    res.json({ message: 'Usuário deletado com sucesso' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});


app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});
