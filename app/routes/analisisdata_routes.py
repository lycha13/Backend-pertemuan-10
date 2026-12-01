from flask import Blueprint, request
from marshmallow import ValidationError
from sqlalchemy.exc import SQLAlchemyError

from app.repositories.analisisdata_repo import TanamanRepository
from app.schemas.agrimanage_schema import TanamanSchema
from app.services.analisisdata_services import TanamanService
from app.utils.response_helper import error_response, fail_response, success_response

analisisdata_bp = Blueprint(
    'analisisdata',
    __name__,
    url_prefix='/api/v1/analisisdata'
)

service = TanamanService(TanamanRepository())
tanaman_create_schema = TanamanSchema()
tanaman_update_schema = TanamanSchema(partial=True)


@analisisdata_bp.route('', methods=['GET'])
def get_tanamans():
    try:
        data, code = service.fetch_all()
        return success_response(data={"tanamans": data}, code=code)
    except SQLAlchemyError as e:
        return error_response(str(e))


@analisisdata_bp.route('/<int:tanaman_id>', methods=['GET'])
def get_tanaman_by_id(tanaman_id):
    try:
        data, code = service.get_tanaman_by_id(tanaman_id)

        if code != 200:
            return fail_response(data, code)

        return success_response(data={"tanaman": data}, code=code)
    except SQLAlchemyError as e:
        return error_response(str(e))


@analisisdata_bp.route('', methods=['POST'])
def create_tanaman():
    if not request.is_json:
        return fail_response(
            {"content_type": "Header harus application/json"}, 400
        )

    raw_payload = request.get_json(silent=True)
    if raw_payload is None:
        return fail_response(
            {"json": "Sintaksis JSON rusak atau kosong"}, 400
        )

    try:
        validated_data = tanaman_create_schema.load(raw_payload)
        res, code = service.add_tanaman(validated_data)

        if code == 400:
            return fail_response(res, code)

        return success_response(
            data={"tanaman": res},
            message="Tanaman berhasil disimpan",
            code=code
        )
    except ValidationError as err:
        return fail_response(err.messages, 422)
    except SQLAlchemyError as e:
        return error_response(str(e))


@analisisdata_bp.route('/<int:tanaman_id>', methods=['PUT'])
def update_tanaman(tanaman_id):
    if not request.is_json:
        return fail_response(
            {"content_type": "Header harus application/json"}, 400
        )

    raw_payload = request.get_json(silent=True)
    if raw_payload is None:
        return fail_response(
            {"json": "Sintaksis JSON rusak atau kosong"}, 400
        )

    try:
        validated_data = tanaman_update_schema.load(raw_payload)
        res, code = service.update_tanaman(tanaman_id, validated_data)

        if code != 200:
            return fail_response(res, code)

        return success_response(
            data={"tanaman": res},
            message="Data tanaman berhasil diperbarui",
            code=code
        )
    except ValidationError as err:
        return fail_response(err.messages, 422)
    except SQLAlchemyError as e:
        return error_response(str(e))


@analisisdata_bp.route('/<int:tanaman_id>', methods=['DELETE'])
def delete_tanaman(tanaman_id):
    try:
        res, code = service.delete_tanaman(tanaman_id)

        if code != 200:
            return fail_response(res, code)

        return success_response(data=res, message=res["message"], code=code)
    except SQLAlchemyError as e:
        return error_response(str(e))