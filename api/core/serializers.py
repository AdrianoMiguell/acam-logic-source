from rest_framework import serializers
from .models import Socio, Parceiro, Beneficio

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
