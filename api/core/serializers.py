from rest_framework import serializers
from .models import Socio, Parceiro, Beneficio, Mensalidade, Configuracao

class SocioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Socio
        fields = '__all__'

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


