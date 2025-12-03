import { Op } from 'sequelize'
import { Request, Response, NextFunction } from 'express'
import * as utils from '../../../lib/utils'
import { ProductModel } from '../../../models/product'

export function searchProducts () {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      let criteria: string = (req.query.q === 'undefined' || req.query.q == null)
        ? ''
        : String(req.query.q)

      if (criteria.length > 200) {
        criteria = criteria.substring(0, 200)
      }

      const suspiciousPattern = /(\b(union|select|insert|update|delete|drop|alter|truncate|exec|execute)\b|--|;|\/\*|\*\/)/ig
      criteria = criteria.replaceAll(suspiciousPattern, ' ')
      const sanitizeLike = (s: string) => s.replaceAll('\\', '').replaceAll('%', '').replaceAll('_', '')

      const likePattern = `%${sanitizeLike(criteria)}%`

      const products = await ProductModel.findAll({
        where: {
          [Op.or]: [
            { name: { [Op.like]: likePattern } },
            { description: { [Op.like]: likePattern } }
          ]
        },
        order: [['name', 'ASC']]
      })

      for (const product of products) {
        product.name = (req as any).__(product.name)
        product.description = (req as any).__(product.description)
      }

  res.json(utils.queryResultToJson(products))
    } catch (error: any) {
      next(error.parent ?? error)
    }
  }
}