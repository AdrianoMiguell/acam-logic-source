from rest_framework import serializers
from .models import Socio, Parceiro, Beneficio, Mensalidade, Configuracao
from .permissions import is_admin_user

class SocioSerializer(serializers.ModelSerializer):
    usuario_vinculado_id = serializers.SerializerMethodField()
    usuario_vinculado_nome = serializers.SerializerMethodField()
    usuario_vinculado_cargo = serializers.SerializerMethodField()

    class Meta:
        model = Socio
        fields = '__all__'

    def _get_usuario(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None
        try:
            u = obj.usuario
        except Exception:
            return None
        if is_admin_user(request.user) or (u and u.pk == request.user.pk):
            return u
        return None

    def get_usuario_vinculado_id(self, obj):
        u = self._get_usuario(obj)
        return u.id if u else None

    def get_usuario_vinculado_nome(self, obj):
        u = self._get_usuario(obj)
        return u.nome_completo if u else None

    def get_usuario_vinculado_cargo(self, obj):
        u = self._get_usuario(obj)
        return u.cargo_associacao if u else None

class BeneficioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Beneficio
        fields = '__all__'

class ParceiroSerializer(serializers.ModelSerializer):
    beneficios = BeneficioSerializer(many=True, read_only=True)

    class Meta:
        model = Parceiro
        fields = ['id', 'nome_empresa', 'ramo_atividade', 'telefone', 'beneficios']

class MensalidadeSerializer(serializers.ModelSerializer):
    socio_nome = serializers.ReadOnlyField(source='socio.nome')

    class Meta:
        model = Mensalidade
        fields = '__all__'


class ConfiguracaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Configuracao
        fields = ['id', 'chave', 'nome', 'valor', 'descricao', 'created_at', 'updated_at']
        extra_kwargs = {
            'valor': {'allow_blank': True, 'required': False},
        }


